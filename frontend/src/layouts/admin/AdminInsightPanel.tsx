/**
 * AdminInsightPanel.tsx
 * Right-side 4-column insight panel for admin layout.
 * Shows system health, ML model info, alert queue summary.
 */
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { alertsApi } from '../../services/api';
import { Server, Cpu, Database, Activity, Clock, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import type { DashboardStats, SeverityDistribution } from '../../types';

const SYS_METRICS = [
    { label: 'API Gateway', status: 'Operational', latency: '12ms', icon: Server, color: '#22c55e' },
    { label: 'ML Engine', status: 'Heuristic', latency: '—', icon: Cpu, color: '#f59e0b' },
    { label: 'Database', status: 'Operational', latency: '4ms', icon: Database, color: '#22c55e' },
    { label: 'Auth Service', status: 'Operational', latency: '8ms', icon: ShieldCheck, color: '#22c55e' },
];

function StatusDot({ color }: { color: string }) {
    return <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />;
}

export function AdminInsightPanel() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [sevDist, setSevDist] = useState<SeverityDistribution[]>([]);
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        const load = async () => {
            try {
                const [s, d] = await Promise.all([
                    alertsApi.dashboardStats(),
                    alertsApi.severityDistribution(),
                ]);
                setStats(s.data);
                setSevDist(d.data);
            } catch { /* silent */ }
        };
        load();
        const iv = setInterval(load, 60000);
        return () => clearInterval(iv);
    }, []);

    useEffect(() => {
        const iv = setInterval(() => setNow(new Date()), 10000);
        return () => clearInterval(iv);
    }, []);

    const total = sevDist.reduce((s, e) => s + e.count, 0) || 1;

    return (
        <motion.div
            initial={{ x: 16, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.22, delay: 0.08 }}
            className="flex h-full flex-col text-[12px]"
            style={{ color: 'var(--t-text-primary)' }}
        >
            {/* Header */}
            <div className="px-4 py-3" style={{ borderBottom: '1px solid var(--t-border)' }}>
                <div className="flex items-center gap-2">
                    <Activity size={13} style={{ color: '#2563EB' }} />
                    <p className="text-[12px] font-semibold">System Overview</p>
                </div>
                <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-widest"
                    style={{ color: 'var(--t-text-muted)' }}>
                    {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · Auto-refresh 60s
                </p>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 px-3 py-3">

                {/* Service health */}
                <div>
                    <p className="mb-2 text-[9px] font-semibold uppercase tracking-widest"
                        style={{ color: 'var(--t-text-muted)' }}>Service Health</p>
                    <div className="space-y-1.5">
                        {SYS_METRICS.map(({ label, status, latency, icon: Icon, color }) => (
                            <div key={label} className="flex items-center gap-2 rounded px-2.5 py-2"
                                style={{ background: 'var(--t-bg-raised)', border: '1px solid var(--t-border-faint)' }}>
                                <Icon size={12} style={{ color }} className="shrink-0" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-[10px] font-medium" style={{ color: 'var(--t-text-primary)' }}>{label}</p>
                                    <p className="text-[9px]" style={{ color: 'var(--t-text-muted)' }}>{status}</p>
                                </div>
                                <div className="text-right">
                                    <StatusDot color={color} />
                                    <p className="font-mono text-[9px] mt-0.5" style={{ color: 'var(--t-text-muted)' }}>{latency}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Divider */}
                <div style={{ height: '1px', background: 'var(--t-border-faint)' }} />

                {/* Alert volume */}
                <div>
                    <p className="mb-2 text-[9px] font-semibold uppercase tracking-widest"
                        style={{ color: 'var(--t-text-muted)' }}>Alert Distribution</p>
                    <div className="space-y-1.5">
                        {[
                            { sev: 'Critical', color: '#EF4444' },
                            { sev: 'High', color: '#EF4444' },
                            { sev: 'Medium', color: '#F59E0B' },
                            { sev: 'Low', color: '#3B82F6' },
                        ].map(({ sev, color }) => {
                            const count = sevDist.find(s => s.severity === sev)?.count ?? 0;
                            const pct = Math.round((count / total) * 100);
                            return (
                                <div key={sev} className="flex items-center gap-2">
                                    <span className="w-12 text-[9px] font-medium" style={{ color }}>{sev}</span>
                                    <div className="flex-1 h-1 rounded-full overflow-hidden"
                                        style={{ background: 'var(--t-bg-raised)' }}>
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${pct}%` }}
                                            transition={{ duration: 0.4, ease: 'easeOut' }}
                                            className="h-full rounded-full"
                                            style={{ background: color }}
                                        />
                                    </div>
                                    <span className="w-7 text-right font-mono text-[9px] font-bold"
                                        style={{ color: 'var(--t-text-secondary)' }}>{count}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Divider */}
                <div style={{ height: '1px', background: 'var(--t-border-faint)' }} />

                {/* Ticket queue */}
                {stats && (
                    <div>
                        <p className="mb-2 text-[9px] font-semibold uppercase tracking-widest"
                            style={{ color: 'var(--t-text-muted)' }}>Ticket Queue</p>
                        <div className="grid grid-cols-3 gap-1.5">
                            {[
                                { label: 'Open', v: stats.open_count, color: '#3B82F6' },
                                { label: 'Active', v: stats.investigating_count, color: '#F59E0B' },
                                { label: 'Closed', v: stats.closed_count, color: '#475569' },
                            ].map(({ label, v, color }) => (
                                <div key={label} className="rounded p-2 text-center"
                                    style={{ background: 'var(--t-bg-raised)', border: '1px solid var(--t-border-faint)' }}>
                                    <p className="text-[18px] font-bold tabular-nums leading-tight" style={{ color }}>{v}</p>
                                    <p className="text-[9px] uppercase tracking-wider mt-0.5"
                                        style={{ color: 'var(--t-text-muted)' }}>{label}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* ML config */}
                <div>
                    <p className="mb-2 text-[9px] font-semibold uppercase tracking-widest"
                        style={{ color: 'var(--t-text-muted)' }}>ML Configuration</p>
                    <div className="space-y-1">
                        {[
                            { k: 'Classifier', v: 'RandomForest (fallback)' },
                            { k: 'Anomaly', v: 'IsolationForest (fallback)' },
                            { k: 'LLM', v: 'Template (disabled)' },
                            { k: 'Features', v: '9 extracted fields' },
                        ].map(({ k, v }) => (
                            <div key={k} className="flex items-start justify-between gap-2 rounded px-2 py-1.5"
                                style={{ background: 'var(--t-bg-raised)' }}>
                                <span className="text-[9px] uppercase tracking-wider"
                                    style={{ color: 'var(--t-text-muted)' }}>{k}</span>
                                <span className="text-right text-[10px] font-medium"
                                    style={{ color: 'var(--t-text-secondary)' }}>{v}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="flex items-center gap-1.5 px-3 py-2"
                style={{ borderTop: '1px solid var(--t-border)' }}>
                <Clock size={10} style={{ color: 'var(--t-text-muted)' }} />
                <span className="text-[9px]" style={{ color: 'var(--t-text-muted)' }}>
                    Last refresh: {now.toLocaleTimeString()}
                </span>
            </div>
        </motion.div>
    );
}
