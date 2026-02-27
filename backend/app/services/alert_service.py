"""
Alert Service — orchestrates alert ingestion with AI processing pipeline.
Coordinates: severity classification → anomaly detection → LLM summarization.
"""

from datetime import datetime, timezone, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_

from app.models.alert import Alert, AlertSeverity, AlertStatus
from app.schemas.alert import AlertCreate, AlertUpdate, AIAnalysis
from app.ai_engine.severity_classifier import get_classifier
from app.ai_engine.anomaly_detector import get_detector
from app.ai_engine.llm_summarizer import generate_threat_summary
from app.core.logging import get_logger

logger = get_logger(__name__)


async def ingest_alert(alert_data: AlertCreate, db: AsyncSession) -> Alert:
    """
    Ingest a new alert and run the full AI processing pipeline:
    1. Store raw alert
    2. Run severity classification
    3. Run anomaly detection
    4. Generate LLM threat summary
    5. Persist results and return enriched alert
    """
    # Step 1 — Persist raw alert immediately
    alert = Alert(
        source_ip=alert_data.source_ip,
        destination_ip=alert_data.destination_ip,
        event_type=alert_data.event_type,
        port=alert_data.port,
        raw_log=alert_data.raw_log,
        timestamp=alert_data.timestamp or datetime.now(timezone.utc),
        status=AlertStatus.open,
    )
    db.add(alert)
    await db.flush()  # Get assigned ID without committing

    logger.info(f"Alert {alert.id} ingested: {alert.event_type} from {alert.source_ip}")

    # Step 2 — Severity Classification
    try:
        classifier = get_classifier()
        severity, confidence = classifier.predict(
            source_ip=alert.source_ip,
            destination_ip=alert.destination_ip,
            event_type=alert.event_type,
            port=alert.port,
            raw_log=alert.raw_log,
        )
        alert.predicted_severity = AlertSeverity(severity)
        alert.confidence_score = round(confidence, 4)
        logger.debug(f"Alert {alert.id} severity: {severity} ({confidence:.2%})")
    except Exception as exc:
        logger.error(f"Severity classification failed for alert {alert.id}: {exc}")
        alert.predicted_severity = AlertSeverity.medium
        alert.confidence_score = 0.0

    # Step 3 — Anomaly Detection
    try:
        detector = get_detector()
        anomaly_score, is_anomaly = detector.score(
            source_ip=alert.source_ip,
            destination_ip=alert.destination_ip,
            event_type=alert.event_type,
            port=alert.port,
            raw_log=alert.raw_log,
        )
        alert.anomaly_score = anomaly_score
        alert.is_anomaly = is_anomaly
        logger.debug(f"Alert {alert.id} anomaly: score={anomaly_score}, flagged={is_anomaly}")
    except Exception as exc:
        logger.error(f"Anomaly detection failed for alert {alert.id}: {exc}")
        alert.anomaly_score = 0.0
        alert.is_anomaly = False

    # Step 4 — LLM Threat Summary (async, graceful)
    try:
        threat_summary, recommended_action = await generate_threat_summary(
            source_ip=alert.source_ip,
            destination_ip=alert.destination_ip,
            event_type=alert.event_type,
            port=alert.port,
            raw_log=alert.raw_log,
            severity=alert.predicted_severity.value,
            confidence=alert.confidence_score or 0.0,
            anomaly_score=alert.anomaly_score or 0.0,
            is_anomaly=alert.is_anomaly or False,
        )
        alert.threat_summary = threat_summary
        alert.recommended_action = recommended_action
    except Exception as exc:
        logger.error(f"LLM summarization failed for alert {alert.id}: {exc}")
        alert.threat_summary = "Summary generation failed. Please review manually."
        alert.recommended_action = "Manual review required."

    await db.flush()
    await db.refresh(alert)
    logger.info(
        f"Alert {alert.id} fully processed — severity={alert.predicted_severity}, "
        f"anomaly={alert.is_anomaly}"
    )
    return alert


async def get_alert_by_id(alert_id: int, db: AsyncSession) -> Alert | None:
    result = await db.execute(select(Alert).where(Alert.id == alert_id))
    return result.scalar_one_or_none()


async def list_alerts(
    db: AsyncSession,
    page: int = 1,
    page_size: int = 20,
    severity: str | None = None,
    status: str | None = None,
    event_type: str | None = None,
) -> tuple[list[Alert], int]:
    """Paginated alert listing with optional filters."""
    query = select(Alert)
    count_query = select(func.count()).select_from(Alert)

    filters = []
    if severity:
        filters.append(Alert.predicted_severity == AlertSeverity(severity))
    if status:
        filters.append(Alert.status == AlertStatus(status))
    if event_type:
        filters.append(Alert.event_type.ilike(f"%{event_type}%"))

    if filters:
        query = query.where(and_(*filters))
        count_query = count_query.where(and_(*filters))

    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    query = (
        query.order_by(Alert.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    result = await db.execute(query)
    alerts = list(result.scalars().all())

    return alerts, total


async def update_alert(
    alert_id: int,
    update_data: AlertUpdate,
    db: AsyncSession,
) -> Alert | None:
    """Update alert status and analyst notes."""
    alert = await get_alert_by_id(alert_id, db)
    if not alert:
        return None

    if update_data.status is not None:
        alert.status = update_data.status
    if update_data.analyst_notes is not None:
        alert.analyst_notes = update_data.analyst_notes

    await db.flush()
    await db.refresh(alert)
    return alert


async def get_dashboard_stats(db: AsyncSession) -> dict:
    """Compute summary statistics for the SOC dashboard."""
    now = datetime.now(timezone.utc)
    # Use naive datetime for SQLite compatibility
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0).replace(tzinfo=None)

    # Total today
    total_today = await db.scalar(
        select(func.count()).select_from(Alert).where(Alert.created_at >= today_start)
    )

    # High/Critical severity today
    high_count = await db.scalar(
        select(func.count()).select_from(Alert).where(
            and_(
                Alert.created_at >= today_start,
                Alert.predicted_severity.in_([AlertSeverity.high, AlertSeverity.critical]),
            )
        )
    )

    # Anomalies today
    anomaly_count = await db.scalar(
        select(func.count()).select_from(Alert).where(
            and_(Alert.created_at >= today_start, Alert.is_anomaly == True)
        )
    )

    # Status breakdown (all time)
    open_count = await db.scalar(
        select(func.count()).select_from(Alert).where(Alert.status == AlertStatus.open)
    )
    investigating_count = await db.scalar(
        select(func.count()).select_from(Alert).where(
            Alert.status == AlertStatus.investigating
        )
    )
    closed_count = await db.scalar(
        select(func.count()).select_from(Alert).where(Alert.status == AlertStatus.closed)
    )

    return {
        "total_today": total_today or 0,
        "high_severity_count": high_count or 0,
        "anomaly_count": anomaly_count or 0,
        "open_count": open_count or 0,
        "investigating_count": investigating_count or 0,
        "closed_count": closed_count or 0,
    }


async def get_severity_distribution(db: AsyncSession) -> list[dict]:
    result = await db.execute(
        select(Alert.predicted_severity, func.count().label("count"))
        .group_by(Alert.predicted_severity)
        .order_by(func.count().desc())
    )
    return [
        {"severity": row.predicted_severity.value if row.predicted_severity else "Unknown", "count": row.count}
        for row in result.all()
    ]


async def get_top_source_ips(db: AsyncSession, limit: int = 10) -> list[dict]:
    result = await db.execute(
        select(Alert.source_ip, func.count().label("count"))
        .group_by(Alert.source_ip)
        .order_by(func.count().desc())
        .limit(limit)
    )
    return [{"source_ip": row.source_ip, "count": row.count} for row in result.all()]


async def get_alerts_over_time(db: AsyncSession, hours: int = 24) -> list[dict]:
    """Return hourly alert counts for the last N hours (SQLite + PostgreSQL compatible)."""
    from collections import defaultdict
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    cutoff_naive = cutoff.replace(tzinfo=None)

    result = await db.execute(
        select(Alert.created_at)
        .where(Alert.created_at >= cutoff_naive)
        .order_by(Alert.created_at)
    )
    rows = result.scalars().all()

    # Bucket into hours on the Python side — works on any DB
    buckets: dict[str, int] = defaultdict(int)
    for ts in rows:
        if ts is None:
            continue
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
        hour_key = ts.strftime("%Y-%m-%dT%H:00:00")
        buckets[hour_key] += 1

    return [{"hour": h, "count": c} for h, c in sorted(buckets.items())]
