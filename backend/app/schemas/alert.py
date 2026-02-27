"""
Pydantic V2 schemas for Alert API contracts.
Follows multi-model pattern: Base → Create → Update → Response
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, IPvAnyAddress

from app.models.alert import AlertSeverity, AlertStatus


class AlertCreate(BaseModel):
    source_ip: str = Field(..., description="Source IP address of the event")
    destination_ip: str = Field(..., description="Destination IP address")
    event_type: str = Field(..., min_length=1, max_length=100, description="Type of security event")
    port: Optional[int] = Field(None, ge=1, le=65535, description="Network port involved")
    raw_log: str = Field(..., min_length=1, description="Raw log string from the source system")
    timestamp: Optional[datetime] = Field(None, description="Event timestamp (defaults to now)")


class AlertUpdate(BaseModel):
    status: Optional[AlertStatus] = None
    analyst_notes: Optional[str] = Field(None, max_length=5000)


class AIAnalysis(BaseModel):
    predicted_severity: AlertSeverity
    confidence_score: float = Field(..., ge=0.0, le=1.0)
    anomaly_score: float
    is_anomaly: bool
    threat_summary: str
    recommended_action: str


class AlertResponse(BaseModel):
    id: int
    source_ip: str
    destination_ip: str
    event_type: str
    port: Optional[int]
    raw_log: str
    timestamp: Optional[datetime]
    predicted_severity: Optional[AlertSeverity]
    confidence_score: Optional[float]
    anomaly_score: Optional[float]
    is_anomaly: Optional[bool]
    threat_summary: Optional[str]
    recommended_action: Optional[str]
    status: AlertStatus
    analyst_notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AlertListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[AlertResponse]


class DashboardStats(BaseModel):
    total_today: int
    high_severity_count: int
    anomaly_count: int
    open_count: int
    investigating_count: int
    closed_count: int


class TopSourceIP(BaseModel):
    source_ip: str
    count: int


class SeverityDistribution(BaseModel):
    severity: str
    count: int


class AlertsOverTime(BaseModel):
    hour: str
    count: int
