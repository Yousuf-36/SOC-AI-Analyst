/**
 * AdminDashboard.tsx
 * Strategic oversight page for admin role.
 * Tabs: System Health | ML Stats | API Uptime | Audit
 * 8-column main area (plus 4-col insight panel injected by AdminLayout).
 */
import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
    AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, LineChart, Line
} from 'recharts';
import {
    Shield, Bell, Users, Server, AlertTriangle,
    Activity, CheckCircle2, Clock, RefreshCw, Database,
    Cpu, TrendingUp, FileText
} from 'lucide-react';
import { alertsApi } from '../../services/api';
import type { DashboardStats, AlertsOverTime, TopSourceIP } from '../../types';

/* ─────────────────────────────────────────────────── */
const CHART_STYLE = {
    contentStyle: {
        background: '#1E293B',
        border: '1px solid #334155',
        borderRadius: 6,
        fontSize: 11,
        color: '#E2E8F0',
    },
    labelStyle: { color: '#94A3B8' },
};

function SectionTitle({ children }: { children: React.ReactNode }) {
    return (
        <div className="mb-4 flex items-center gap-2">
            <span className="h-3 w-0.5 rounded-r" style={{ background: '#2563EB' }} />
            <p className="text-[13px] font-semibold" style={{ color: 'var(--t-text-primary)' }}>{children}</p>
        </div>
    );
}

function KpiCard({
    label, value, sub, icon: Icon, iconColor, accent = false
}: {
    label: string; value: string | number; sub?: string;
    icon: React.ElementType; iconColor: string; accent?: boolean;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="relative overflow-hidden rounded-md p-4"
            style={{
                background: 'var(--t-bg-surface)',
                border: `1px solid var(--t-border)`,
                borderLeft: accent ? `2px solid ${iconColor}` : `1px solid var(--t-border)`,
            }}
        >
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-[9px] font-semibold uppercase tracking-widest mb-1.5"
                        style={{ color: 'var(--t-text-muted)' }}>{label}</p>
                    <p className="text-[26px] font-bold tabular-nums leading-none"
                        style={{ color: 'var(--t-text-primary)' }}>{value}</p>
                    {sub && (
                        <p className="mt-1.5 text-[10px]" style={{ color: 'var(--t-text-muted)' }}>{sub}</p>
                    )}
                </div>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded"
                    style={{ background: `${iconColor}18`, border: `1px solid ${iconColor}30` }}>
                    <Icon size={15} style={{ color: iconColor }} />
                </div>
            </div>
        </motion.div>
    );
}

/* Simulated API uptime data (real endpoint would supply this) */
function buildFakeUptimeData() {
    return Array.from({ length: 24 }, (_, i) => ({
        hour: `${String(i).padStart(2, '0')}:00`,
        uptime: 99 + Math.random() * 0.9,
        latency: 8 + Math.floor(Math.random() * 12),
    }));
}

/* Simulated DB performance */
function buildFakeDbData() {
    return Array.from({ length: 12 }, (_, i) => ({
        label: `${i * 5}m`,
        queries: 20 + Math.floor(Math.random() * 60),
        avgMs: 2 + Math.random() * 8,
    }));
}

/* Simulated user list */
const MOCK_USERS = [
    { username: 'admin', role: 'admin', status: 'Active', last: '2 min ago' },
    { username: 'karan_soc', role: 'analyst', status: 'Active', last: '5 min ago' },
    { username: 'priya_hunt', role: 'analyst', status: 'Active', last: '12 min ago' },
    { username: 'ravi_triage', role: 'analyst', status: 'Idle', last: '38 min ago' },
    { username: 'soc_bot', role: 'analyst', status: 'Offline', last: '2h ago' },
];

/* Simulated audit log */
const MOCK_AUDIT = [
    { ts: '14:08:12', actor: 'admin', action: 'Updated alert #47 → Closed', level: 'info' },
    { ts: '14:06:55', actor: 'karan_soc', action: 'Took ownership of alert #52', level: 'info' },
    { ts: '14:04:20', actor: 'priya_hunt', action: 'Ingested new alert (SQL Injection)', level: 'warn' },
    { ts: '14:01:01', actor: 'system', action: 'ML heuristic fallback triggered', level: 'warn' },
    { ts: '13:55:32', actor: 'ravi_triage', action: 'Updated status on alert #39', level: 'info' },
    { ts: '13:49:14', actor: 'system', action: 'DB schema check — OK', level: 'info' },
];

/* ─────────────────────────────────────────────────── */
export default function AdminDashboard() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [timeSeries, setTimeSeries] = useState<AlertsOverTime[]>([]);
    const [topIPs, setTopIPs] = useState<TopSourceIP[]>([]);
    const [loading, setLoading] = useState(true);
    const [lastRefresh, setLastRefresh] = useState(new Date());
    const [uptimeData] = useState(buildFakeUptimeData);
    const [dbData] = useState(buildFakeDbData);

    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const [s, t, ip] = await Promise.all([
                alertsApi.dashboardStats(),
                alertsApi.alertsOverTime(24),
                alertsApi.topSourceIps(6),
            ]);
            setStats(s.data);
            setTimeSeries(t.data);
            setTopIPs(ip.data);
            setLastRefresh(new Date());
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchAll(); const iv = setInterval(fetchAll, 45000); return () => clearInterval(iv); }, [fetchAll]);

    const fmtHour = (h: string) => {
        try { return new Date(h).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
        catch { return h; }
    };

    return (
        <div className="p-5 space-y-6">

            {/* ── Page header ── */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-[22px] font-bold tracking-tight"
                        style={{ color: 'var(--t-text-primary)' }}>
                        Operations Control Center
                    </h1>
                    <p className="mt-0.5 text-[11px]" style={{ color: 'var(--t-text-muted)' }}>
                        Strategic oversight — infrastructure analytics &amp; system health
                        &nbsp;·&nbsp; Refreshed {lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                </div>
                <button
                    onClick={fetchAll}
                    className="flex items-center gap-1.5 rounded px-3 py-1.5 text-[11px] font-medium transition-colors duration-150"
                    style={{
                        color: 'var(--t-text-muted)',
                        border: '1px solid var(--t-border)',
                        background: 'var(--t-bg-surface)',
                    }}
                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--t-text-primary)')}
                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--t-text-muted)')}
                >
                    <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                    Refresh
                </button>
            </div>

            {/* ── KPI Row ── */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <KpiCard label="Alerts Today" value={stats?.total_today ?? '—'} icon={Bell} iconColor="#2563EB" accent />
                <KpiCard label="Open Cases" value={stats?.open_count ?? '—'} icon={AlertTriangle} iconColor="#EF4444" accent />
                <KpiCard label="Anomaly Flags" value={stats?.anomaly_count ?? '—'} icon={Activity} iconColor="#F59E0B" accent />
                <KpiCard label="Resolved Today" value={stats?.closed_count ?? '—'} icon={CheckCircle2} iconColor="#22c55e" accent />
            </div>

            {/* ── System status mini-row ── */}
            <div className="grid grid-cols-4 gap-2">
                {[
                    { label: 'API', color: '#22c55e', val: '99.9%', sub: 'Uptime' },
                    { label: 'DB', color: '#22c55e', val: '4ms', sub: 'Avg query' },
                    { label: 'ML', color: '#f59e0b', val: 'Fallback', sub: 'Mode' },
                    { label: 'Auth', color: '#22c55e', val: 'JWT', sub: 'Active' },
                ].map(({ label, color, val, sub }) => (
                    <div key={label} className="flex items-center gap-2.5 rounded-md p-3"
                        style={{ background: 'var(--t-bg-surface)', border: '1px solid var(--t-border)' }}>
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
                        <div>
                            <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--t-text-muted)' }}>{label}</p>
                            <p className="text-[14px] font-bold" style={{ color: 'var(--t-text-primary)' }}>{val}</p>
                            <p className="text-[9px]" style={{ color: 'var(--t-text-muted)' }}>{sub}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Chart row: Alert volume + API uptime ── */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">

                {/* Alert volume — 7 cols */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.25 }}
                    className="rounded-md p-4 xl:col-span-7"
                    style={{ background: 'var(--t-bg-surface)', border: '1px solid var(--t-border)' }}
                >
                    <SectionTitle>Alert Volume (24h)</SectionTitle>
                    <ResponsiveContainer width="100%" height={150}>
                        <AreaChart data={timeSeries.map(d => ({ ...d, hour: fmtHour(d.hour) }))}>
                            <defs>
                                <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.2} />
                                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
                            <XAxis dataKey="hour" tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                            <YAxis tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} width={22} />
                            <Tooltip {...CHART_STYLE} />
                            <Area type="monotone" dataKey="count" stroke="#2563EB" strokeWidth={1.5}
                                fill="url(#blueGrad)" dot={false} activeDot={{ r: 3, fill: '#60A5FA' }} animationDuration={400} />
                        </AreaChart>
                    </ResponsiveContainer>
                </motion.div>

                {/* API latency — 5 cols */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.25, delay: 0.06 }}
                    className="rounded-md p-4 xl:col-span-5"
                    style={{ background: 'var(--t-bg-surface)', border: '1px solid var(--t-border)' }}
                >
                    <SectionTitle>API Latency (24h sim.)</SectionTitle>
                    <ResponsiveContainer width="100%" height={150}>
                        <LineChart data={uptimeData}>
                            <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
                            <XAxis dataKey="hour" tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} interval={5} />
                            <YAxis tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} width={26} unit="ms" />
                            <Tooltip {...CHART_STYLE} />
                            <Line type="monotone" dataKey="latency" stroke="#22c55e" strokeWidth={1.5} dot={false}
                                activeDot={{ r: 3, fill: '#4ade80' }} animationDuration={400} />
                        </LineChart>
                    </ResponsiveContainer>
                </motion.div>
            </div>

            {/* ── DB performance + Top IPs ── */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">

                {/* DB query volume */}
                <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: 0.08 }}
                    className="rounded-md p-4 xl:col-span-7"
                    style={{ background: 'var(--t-bg-surface)', border: '1px solid var(--t-border)' }}
                >
                    <SectionTitle>Database Query Volume (sim.)</SectionTitle>
                    <ResponsiveContainer width="100%" height={120}>
                        <BarChart data={dbData} margin={{ left: -20 }}>
                            <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
                            <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#475569', fontSize: 9 }} axisLine={false} tickLine={false} />
                            <Tooltip {...CHART_STYLE} />
                            <Bar dataKey="queries" fill="rgba(37,99,235,0.55)" radius={[3, 3, 0, 0]} animationDuration={400} />
                        </BarChart>
                    </ResponsiveContainer>
                </motion.div>

                {/* Top Source IPs */}
                <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: 0.1 }}
                    className="rounded-md p-4 xl:col-span-5"
                    style={{ background: 'var(--t-bg-surface)', border: '1px solid var(--t-border)' }}
                >
                    <SectionTitle>Top Threat Sources</SectionTitle>
                    <div className="space-y-2">
                        {topIPs.map((ip, i) => {
                            const pct = Math.round((ip.count / (topIPs[0]?.count || 1)) * 100);
                            return (
                                <div key={ip.source_ip} className="flex items-center gap-2">
                                    <span className="w-4 text-[9px] text-right" style={{ color: 'var(--t-text-muted)' }}>{i + 1}</span>
                                    <span className="w-28 shrink-0 font-mono text-[10px]" style={{ color: '#60A5FA' }}>{ip.source_ip}</span>
                                    <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'var(--t-bg-raised)' }}>
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${pct}%` }}
                                            transition={{ duration: 0.35, delay: i * 0.04 }}
                                            className="h-full rounded-full"
                                            style={{ background: 'rgba(37,99,235,0.7)' }}
                                        />
                                    </div>
                                    <span className="font-mono text-[10px] font-bold w-6 text-right"
                                        style={{ color: 'var(--t-text-secondary)' }}>{ip.count}</span>
                                </div>
                            );
                        })}
                    </div>
                </motion.div>
            </div>

            {/* ── Users + Audit ── */}
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">

                {/* User Management */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.22, delay: 0.1 }}
                    className="rounded-md xl:col-span-5"
                    style={{ background: 'var(--t-bg-surface)', border: '1px solid var(--t-border)' }}
                >
                    <div className="flex items-center gap-2 px-4 py-3"
                        style={{ borderBottom: '1px solid var(--t-border)' }}>
                        <Users size={13} style={{ color: '#2563EB' }} />
                        <p className="text-[12px] font-semibold" style={{ color: 'var(--t-text-primary)' }}>User Management</p>
                    </div>
                    <div>
                        {MOCK_USERS.map((u, i) => (
                            <div key={u.username}
                                className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-100"
                                style={{
                                    borderBottom: i < MOCK_USERS.length - 1 ? '1px solid var(--t-border-faint)' : 'none',
                                }}
                                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = 'var(--t-bg-raised)')}
                                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = 'transparent')}
                            >
                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded font-bold text-[9px] uppercase"
                                    style={{
                                        background: u.role === 'admin' ? 'rgba(37,99,235,0.2)' : 'rgba(245,158,11,0.15)',
                                        color: u.role === 'admin' ? '#60A5FA' : '#F59E0B',
                                    }}>
                                    {u.username[0].toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-[11px] font-medium" style={{ color: 'var(--t-text-primary)' }}>{u.username}</p>
                                    <p className="text-[9px] uppercase tracking-wider" style={{ color: 'var(--t-text-muted)' }}>{u.role}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[9px] font-semibold" style={{
                                        color: u.status === 'Active' ? '#22c55e' : u.status === 'Idle' ? '#F59E0B' : '#475569',
                                    }}>{u.status}</p>
                                    <p className="text-[9px]" style={{ color: 'var(--t-text-muted)' }}>{u.last}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </motion.div>

                {/* Audit Log */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.22, delay: 0.12 }}
                    className="rounded-md xl:col-span-7"
                    style={{ background: 'var(--t-bg-surface)', border: '1px solid var(--t-border)' }}
                >
                    <div className="flex items-center gap-2 px-4 py-3"
                        style={{ borderBottom: '1px solid var(--t-border)' }}>
                        <FileText size={13} style={{ color: '#94A3B8' }} />
                        <p className="text-[12px] font-semibold" style={{ color: 'var(--t-text-primary)' }}>Audit Log</p>
                        <span className="ml-auto text-[9px] uppercase tracking-widest"
                            style={{ color: 'var(--t-text-muted)' }}>Last 6 entries</span>
                    </div>
                    <div>
                        {MOCK_AUDIT.map((e, i) => (
                            <div key={i}
                                className="flex items-start gap-3 px-4 py-2.5 transition-colors duration-100"
                                style={{ borderBottom: i < MOCK_AUDIT.length - 1 ? '1px solid var(--t-border-faint)' : 'none' }}
                                onMouseEnter={ev => ((ev.currentTarget as HTMLElement).style.background = 'var(--t-bg-raised)')}
                                onMouseLeave={ev => ((ev.currentTarget as HTMLElement).style.background = 'transparent')}
                            >
                                <span className="font-mono text-[10px] shrink-0" style={{ color: 'var(--t-text-muted)' }}>{e.ts}</span>
                                <span className="shrink-0 rounded px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider"
                                    style={{
                                        background: e.level === 'warn' ? 'rgba(245,158,11,0.12)' : 'rgba(37,99,235,0.1)',
                                        color: e.level === 'warn' ? '#F59E0B' : '#60A5FA',
                                        border: `1px solid ${e.level === 'warn' ? 'rgba(245,158,11,0.2)' : 'rgba(37,99,235,0.2)'}`,
                                    }}>
                                    {e.level}
                                </span>
                                <span className="text-[10px]" style={{ color: 'var(--t-text-secondary)' }}>
                                    <span className="font-semibold" style={{ color: 'var(--t-text-primary)' }}>{e.actor}</span>
                                    {' '}{e.action}
                                </span>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
