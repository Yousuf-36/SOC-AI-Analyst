"""
Alert SQLAlchemy model.
Stores raw security events and their AI-processed analysis results.
Compatible with both PostgreSQL and SQLite (for local dev).
"""

import enum
from datetime import datetime
from sqlalchemy import (
    Text,
    Enum,
    Integer,
    Float,
    DateTime,
    func,
    Index,
    Boolean,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class AlertSeverity(str, enum.Enum):
    low      = "Low"
    medium   = "Medium"
    high     = "High"
    critical = "Critical"


class AlertStatus(str, enum.Enum):
    open          = "Open"
    investigating = "Investigating"
    closed        = "Closed"


class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True,
    )

    # ── Raw event data ────────────────────────────────────────────────────────
    source_ip: Mapped[str]      = mapped_column(Text,    nullable=False, index=True)
    destination_ip: Mapped[str] = mapped_column(Text,    nullable=False, index=True)
    event_type: Mapped[str]     = mapped_column(Text,    nullable=False, index=True)
    port: Mapped[int | None]    = mapped_column(Integer, nullable=True)
    raw_log: Mapped[str]        = mapped_column(Text,    nullable=False)
    timestamp: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # ── AI Analysis results ───────────────────────────────────────────────────
    predicted_severity: Mapped[AlertSeverity | None] = mapped_column(
        Enum(AlertSeverity, name="alert_severity_enum", native_enum=False),
        nullable=True,
        index=True,
    )
    confidence_score: Mapped[float | None]  = mapped_column(Float,   nullable=True)
    anomaly_score: Mapped[float | None]     = mapped_column(Float,   nullable=True)
    is_anomaly: Mapped[bool | None]         = mapped_column(Boolean, nullable=True, default=False)
    threat_summary: Mapped[str | None]      = mapped_column(Text,    nullable=True)
    recommended_action: Mapped[str | None]  = mapped_column(Text,    nullable=True)

    # ── Analyst workflow ──────────────────────────────────────────────────────
    status: Mapped[AlertStatus] = mapped_column(
        Enum(AlertStatus, name="alert_status_enum", native_enum=False),
        nullable=False,
        default=AlertStatus.open,
        index=True,
    )
    analyst_notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    # ── Metadata ──────────────────────────────────────────────────────────────
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.now(),
        index=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    __table_args__ = (
        Index("ix_alerts_created_severity", "created_at", "predicted_severity"),
        Index("ix_alerts_source_ip_created", "source_ip", "created_at"),
    )

    def __repr__(self) -> str:
        return (
            f"<Alert id={self.id} event_type={self.event_type!r} "
            f"severity={self.predicted_severity} status={self.status}>"
        )
