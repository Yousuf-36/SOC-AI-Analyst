/**
 * InsightPanel — persistent right-side panel.
 * Analyst view: recent anomalies + severity summary
 * Admin view:   system metrics + health status
 */
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { alertsApi } from '../../services/api';
import { SeverityBadge } from '../ui/SeverityBadge';
import {
    Zap, AlertTriangle, Activity, Clock, Server, Database, Cpu
} from 'lucide-react';
import type { Alert, AlertListResponse, DashboardStats, SeverityDistribution } from '../../types';
import clsx from 'clsx';

interface InsightPanelProps {
    isAdmin: boolean;
}

function TimeSince({ ts }: { ts: string }) {
    const secs = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
    if (secs < 60) return <>{secs}s ago</>;
    if (secs < 3600) return <>{Math.floor(secs / 60)}m ago</>;
    return <>{Math.floor(secs / 3600)}h ago</>;
}

const SEV_ORDER = ['Critical', 'High', 'Medium', 'Low'];
const SEV_COLORS: Record<string, string> = {
    Critical: '#dc2626', High: '#ea580c', Medium: '#ca8a04', Low: '#16a34a',
};

export function InsightPanel({ isAdmin }: InsightPanelProps) {
    const [anomalies, setAnomalies] = useState<Alert[]>([]);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [sevDist, setSevDist] = useState<SeverityDistribution[]>([]);
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
        const load = async () => {
            try {
                const [alertsRes, statsRes, sevRes] = await Promise.all([
                    alertsApi.list({ page: 1, page_size: 50, status: 'Open' }),
                    alertsApi.dashboardStats(),
                    alertsApi.severityDistribution(),
                ]);
                const data: AlertListResponse = alertsRes.data;
                setAnomalies(data.items.filter(a => a.is_anomaly).slice(0, 6));
                setStats(statsRes.data);
                setSevDist(sevRes.data);
            } catch { /* silently skip */ }
        };
        load();
        const iv = setInterval(load, 45000);
        return () => clearInterval(iv);
    }, []);

    // Tick every 30s for "time since" updates
    useEffect(() => {
        const iv = setInterval(() => setNow(Date.now()), 30000);
        return () => clearInterval(iv);
    }, []);

    const criticalCount = stats?.high_severity_count ?? 0;

    return (
        <motion.div
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.25, delay: 0.1, ease: 'easeOut' }}
            className="flex h-full flex-col"
            style={{ background: 'var(--bg-surface)', borderLeft: '1px solid var(--border)' }}
        >
            {/* Header */}
            <div className="px-4 py-3.5" style={{ borderBottom: '1px solid var(--border)' }}>
                <div className="flex items-center gap-2">
                    <Zap size={13} className="text-violet-400" />
                    <span className="text-[12px] font-semibold text-white">
                        {isAdmin ? 'System Insights' : 'Live Insights'}
                    </span>
                </div>
                <p className="label-xs mt-0.5">Auto-refreshes every 45s</p>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">

                {/* ── Critical alert banner ── */}
                {criticalCount > 0 && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="rounded-md p-3"
                        style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.2)' }}
                    >
                        <div className="flex items-center gap-2">
                            <span className="pulse-critical h-2 w-2 rounded-full bg-red-500" />
                            <span className="text-[11px] font-bold text-red-400 uppercase tracking-wider">
                                {criticalCount} Critical Active
                            </span>
                        </div>
                        <p className="label-sm mt-1">Immediate analyst attention required</p>
                    </motion.div>
                )}

                {/* ── Severity breakdown ── */}
                <div>
                    <p className="label-xs mb-2">Severity Breakdown</p>
                    <div className="space-y-1.5">
                        {SEV_ORDER.map(sev => {
                            const entry = sevDist.find(s => s.severity === sev);
                            const count = entry?.count ?? 0;
                            const total = sevDist.reduce((s, e) => s + e.count, 0) || 1;
                            const pct = Math.round((count / total) * 100);
                            return (
                                <div key={sev} className="flex items-center gap-2">
                                    <span className="w-14 text-[10px] font-medium" style={{ color: SEV_COLORS[sev] }}>{sev}</span>
                                    <div className="flex-1 h-1 rounded-full" style={{ background: 'var(--bg-raised)' }}>
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${pct}%` }}
                                            transition={{ duration: 0.4, delay: 0.05, ease: 'easeOut' }}
                                            className="h-full rounded-full"
                                            style={{ background: SEV_COLORS[sev] }}
                                        />
                                    </div>
                                    <span className="w-6 text-right text-[10px] font-mono font-semibold text-slate-400">{count}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* ── Divider ── */}
                <div className="accent-line" />

                {/* ── Anomaly feed or Admin metrics ── */}
                {isAdmin ? (
                    <AdminMetrics stats={stats} />
                ) : (
                    <AnomalyFeed anomalies={anomalies} key={now} />
                )}

                {/* ── Status counters ── */}
                {stats && (
                    <div>
                        <p className="label-xs mb-2">Ticket Queue</p>
                        <div className="grid grid-cols-3 gap-1.5">
                            {[
                                { label: 'Open', val: stats.open_count, color: '#60a5fa' },
                                { label: 'Active', val: stats.investigating_count, color: '#fbbf24' },
                                { label: 'Closed', val: stats.closed_count, color: '#34d399' },
                            ].map(({ label, val, color }) => (
                                <div key={label} className="rounded p-2 text-center" style={{ background: 'var(--bg-raised)' }}>
                                    <p className="text-[16px] font-bold tabular-nums" style={{ color }}>{val}</p>
                                    <p className="label-xs mt-0.5">{label}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Footer timestamp */}
            <div className="px-3 py-2 flex items-center gap-1.5" style={{ borderTop: '1px solid var(--border)' }}>
                <Clock size={10} className="text-slate-600" />
                <span className="label-xs">{new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
        </motion.div>
    );
}

function AnomalyFeed({ anomalies }: { anomalies: Alert[] }) {
    return (
        <div>
            <div className="mb-2 flex items-center gap-1.5">
                <AlertTriangle size={11} className="text-amber-500" />
                <p className="label-xs text-amber-500/80">Anomaly Feed</p>
            </div>
            {anomalies.length === 0 ? (
                <p className="label-sm text-center py-4">No open anomalies</p>
            ) : (
                <div className="space-y-1">
                    {anomalies.map((a, i) => (
                        <motion.div
                            key={a.id}
                            initial={{ opacity: 0, x: 8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.04, duration: 0.18 }}
                            className={clsx(
                                'rounded px-2.5 py-2 cursor-default',
                                'sev-border-' + (a.predicted_severity?.toLowerCase() ?? 'unknown')
                            )}
                            style={{ background: 'var(--bg-raised)' }}
                        >
                            <div className="flex items-start justify-between gap-1">
                                <span className="text-[11px] font-medium text-white leading-snug truncate">{a.event_type}</span>
                                <SeverityBadge severity={a.predicted_severity} size="sm" />
                            </div>
                            <div className="mt-1 flex items-center gap-2">
                                <span className="font-mono text-[9px] text-cyan-500">{a.source_ip}</span>
                                <span className="label-xs opacity-60">
                                    <TimeSince ts={a.created_at} />
                                </span>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
}

function AdminMetrics({ stats }: { stats: DashboardStats | null }) {
    const metrics = [
        { icon: Server, label: 'API Health', value: 'Nominal', color: '#34d399' },
        { icon: Database, label: 'DB Sessions', value: 'Active', color: '#60a5fa' },
        { icon: Cpu, label: 'ML Engine', value: 'Heuristic fallback', color: '#fbbf24' },
        { icon: Activity, label: 'Total Today', value: String(stats?.total_today ?? '—'), color: '#c4b5fd' },
    ];
    return (
        <div>
            <p className="label-xs mb-2">System Status</p>
            <div className="space-y-1.5">
                {metrics.map(({ icon: Icon, label, value, color }) => (
                    <div key={label} className="flex items-center gap-2.5 rounded px-2.5 py-2" style={{ background: 'var(--bg-raised)' }}>
                        <Icon size={12} style={{ color }} className="shrink-0" />
                        <div className="flex-1 min-w-0">
                            <p className="label-xs">{label}</p>
                            <p className="text-[11px] font-semibold text-white">{value}</p>
                        </div>
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
                    </div>
                ))}
            </div>
        </div>
    );
}
