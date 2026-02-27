// Global TypeScript types for the SOC Analyst UI

export interface User {
    id: number;
    username: string;
    email: string;
    role: 'admin' | 'analyst';
    is_active: boolean;
    created_at: string;
    last_login?: string;
}

export type AlertSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type AlertStatus = 'Open' | 'Investigating' | 'Closed';

export interface Alert {
    id: number;
    source_ip: string;
    destination_ip: string;
    event_type: string;
    port?: number;
    raw_log: string;
    timestamp?: string;
    predicted_severity?: AlertSeverity;
    confidence_score?: number;
    anomaly_score?: number;
    is_anomaly?: boolean;
    threat_summary?: string;
    recommended_action?: string;
    status: AlertStatus;
    analyst_notes?: string;
    created_at: string;
    updated_at: string;
}

export interface AlertListResponse {
    total: number;
    page: number;
    page_size: number;
    items: Alert[];
}

export interface DashboardStats {
    total_today: number;
    high_severity_count: number;
    anomaly_count: number;
    open_count: number;
    investigating_count: number;
    closed_count: number;
}

export interface SeverityDistribution {
    severity: string;
    count: number;
}

export interface TopSourceIP {
    source_ip: string;
    count: number;
}

export interface AlertsOverTime {
    hour: string;
    count: number;
}

export interface TokenResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
    user: User;
}
