"""
Alert routes — ingestion, listing, detail, update, and dashboard analytics.
"""

from fastapi import APIRouter, Depends, HTTPException, Query, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.logging import get_logger
from app.models.user import User
from app.schemas.alert import (
    AlertCreate,
    AlertUpdate,
    AlertResponse,
    AlertListResponse,
    DashboardStats,
    TopSourceIP,
    SeverityDistribution,
    AlertsOverTime,
)
from app.services import alert_service
from app.security.dependencies import get_current_user, get_current_analyst_or_admin

router = APIRouter(prefix="/alerts", tags=["Alerts"])
logger = get_logger(__name__)


@router.post(
    "/",
    response_model=AlertResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Ingest a new security alert",
)
async def create_alert(
    alert_data: AlertCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_analyst_or_admin),
) -> AlertResponse:
    """
    Ingest a raw security event. Automatically triggers:
    - Severity classification (RandomForest)
    - Anomaly detection (IsolationForest)
    - AI threat summary generation (LLM / template)
    """
    alert = await alert_service.ingest_alert(alert_data, db)
    logger.info(
        f"Alert {alert.id} created by user {current_user.username!r}"
    )
    return AlertResponse.model_validate(alert)


@router.get(
    "/",
    response_model=AlertListResponse,
    summary="List alerts with pagination and filters",
)
async def list_alerts(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    severity: str | None = Query(None, description="Filter by severity: Low, Medium, High, Critical"),
    status_filter: str | None = Query(None, alias="status", description="Filter by status"),
    event_type: str | None = Query(None, description="Filter by event type (partial match)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AlertListResponse:
    """Paginated list of ingested alerts with optional filters."""
    alerts, total = await alert_service.list_alerts(
        db=db,
        page=page,
        page_size=page_size,
        severity=severity,
        status=status_filter,
        event_type=event_type,
    )
    return AlertListResponse(
        total=total,
        page=page,
        page_size=page_size,
        items=[AlertResponse.model_validate(a) for a in alerts],
    )


@router.get(
    "/dashboard/stats",
    response_model=DashboardStats,
    summary="Get SOC dashboard summary statistics",
)
async def dashboard_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DashboardStats:
    """Returns today's alert counts, high severity count, and status breakdown."""
    stats = await alert_service.get_dashboard_stats(db)
    return DashboardStats(**stats)


@router.get(
    "/dashboard/severity-distribution",
    response_model=list[SeverityDistribution],
    summary="Severity distribution for pie chart",
)
async def severity_distribution(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[SeverityDistribution]:
    data = await alert_service.get_severity_distribution(db)
    return [SeverityDistribution(**row) for row in data]


@router.get(
    "/dashboard/top-source-ips",
    response_model=list[TopSourceIP],
    summary="Top source IPs by alert volume",
)
async def top_source_ips(
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[TopSourceIP]:
    data = await alert_service.get_top_source_ips(db, limit=limit)
    return [TopSourceIP(**row) for row in data]


@router.get(
    "/dashboard/alerts-over-time",
    response_model=list[AlertsOverTime],
    summary="Hourly alert volume for time-series chart",
)
async def alerts_over_time(
    hours: int = Query(24, ge=1, le=168, description="Number of past hours to include"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[AlertsOverTime]:
    data = await alert_service.get_alerts_over_time(db, hours=hours)
    return [AlertsOverTime(**row) for row in data]


@router.get(
    "/{alert_id}",
    response_model=AlertResponse,
    summary="Get a specific alert by ID",
)
async def get_alert(
    alert_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AlertResponse:
    """Retrieve full alert detail including AI analysis and analyst notes."""
    alert = await alert_service.get_alert_by_id(alert_id, db)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Alert with ID {alert_id} not found.",
        )
    return AlertResponse.model_validate(alert)


@router.patch(
    "/{alert_id}",
    response_model=AlertResponse,
    summary="Update alert status and analyst notes",
)
async def update_alert(
    alert_id: int,
    update_data: AlertUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_analyst_or_admin),
) -> AlertResponse:
    """Update the investigation status or add analyst notes to an alert."""
    alert = await alert_service.update_alert(alert_id, update_data, db)
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Alert with ID {alert_id} not found.",
        )
    logger.info(
        f"Alert {alert_id} updated by {current_user.username!r}: status={alert.status}"
    )
    return AlertResponse.model_validate(alert)
