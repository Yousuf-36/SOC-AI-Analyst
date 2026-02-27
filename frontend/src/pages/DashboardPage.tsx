/**
 * DashboardPage — Enterprise SOC Dashboard
 * 12-col asymmetric grid. Role-based layout via useAuth().
 * No bright gradients. Framer Motion transitions ≤ 300ms.
 */
import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
    AreaChart, Area, PieChart, Pie, Cell, Tooltip,
    ResponsiveContainer, XAxis, YAxis, CartesianGrid, BarChart, Bar
} from 'recharts';
import {
    Bell, AlertTriangle, ShieldAlert, Activity,
    RefreshCw, CheckCircle2, Clock, TrendingUp
} from 'lucide-react';
import { alertsApi } from '../services/api';
import { StatCard } from '../components/ui/StatCard';
import { AlertsTable } from '../components/ui/AlertsTable';
import { useAuth } from '../context/AuthContext';
import type {
    DashboardStats, SeverityDistribution, AlertsOverTime,
    TopSourceIP, Alert, AlertListResponse
} from '../types';

/* ── Constants ─────────────────────────────────────────────────────────── */
const SEV_COLORS: Record<string, string> = {
    Low: '#16a34a', Medium: '#ca8a04', High: '#ea580c', Critical: '#dc2626',
};

const CHART_STYLE = {
    contentStyle: { background: '#0b0b13', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 6, fontSize: 11 },
    labelStyle: { color: '#8b8ba7' },
    itemStyle: { color: '#c4b5fd' },
};

/* ── Section header ─────────────────────────────────────────────────────── */
function SectionLabel({ children }: { children: React.ReactNode }) {
    return (
        <p className="label-xs mb-3 flex items-center gap-2">
            <span className="inline-block h-3 w-0.5 rounded-r bg-violet-600" />
            {children}
        </p>
    );
}

/* ── Main component ─────────────────────────────────────────────────────── */
export default function DashboardPage() {
    const { isAdmin } = useAuth();

    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [severityDist, setSeverityDist] = useState<SeverityDistribution[]>([]);
    const [alertsOverTime, setAlertsOverTime] = useState<AlertsOverTime[]>([]);
    const [topIPs, setTopIPs] = useState<TopSourceIP[]>([]);
    const [recentAlerts, setRecentAlerts] = useState<Alert[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [lastRefresh, setLastRefresh] = useState(new Date());

    const fetchAll = useCallback(async () => {
        setIsLoading(true);
        try {
            const [statsRes, sevRes, timeRes, ipRes, alertsRes] = await Promise.all([
                alertsApi.dashboardStats(),
                alertsApi.severityDistribution(),
                alertsApi.alertsOverTime(24),
                alertsApi.topSourceIps(8),
                alertsApi.list({ page: 1, page_size: isAdmin ? 8 : 12 }),
            ]);
            setStats(statsRes.data);
            setSeverityDist(sevRes.data);
            setAlertsOverTime(timeRes.data);
            setTopIPs(ipRes.data);
            setRecentAlerts((alertsRes.data as AlertListResponse).items);
            setLastRefresh(new Date());
        } catch (err) {
            console.error('Dashboard fetch error:', err);
        } finally {
            setIsLoading(false);
        }
    }, [isAdmin]);

    useEffect(() => {
        fetchAll();
        const iv = setInterval(fetchAll, 30000);
        return () => clearInterval(iv);
    }, [fetchAll]);

    const fmtHour = (h: string) => {
        try { return new Date(h).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
        catch { return h; }
    };

    const criticalOn = Boolean(stats?.high_severity_count && stats.high_severity_count > 0);

    return (
        <div className="p-5 space-y-5">

            {/* ── Page header ──────────────────────────────────────────── */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-[18px] font-bold tracking-tight text-white">
                        {isAdmin ? 'Operations Center' : 'SOC Dashboard'}
                    </h1>
                    <p className="label-sm mt-0.5">
                        {isAdmin ? 'System-wide analytics & health' : 'Real-time threat monitoring'}
                        &nbsp;· Refreshed {lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                </div>
                <button
                    onClick={fetchAll}
                    className="flex items-center gap-1.5 rounded px-3 py-1.5 text-[11px] font-medium text-slate-500 transition-colors duration-150 hover:bg-white/5 hover:text-white"
                    style={{ border: '1px solid var(--border)' }}
                >
                    <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
                    Refresh
                </button>
            </div>

            {/* ── Critical alert banner ─────────────────────────────────── */}
            {criticalOn && (
                <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center gap-3 rounded-md px-4 py-2.5"
                    style={{ background: 'rgba(220,38,38,0.07)', border: '1px solid rgba(220,38,38,0.2)' }}
                >
                    <span className="pulse-critical h-2 w-2 shrink-0 rounded-full bg-red-500" />
                    <p className="text-[12px] font-semibold text-red-400">
                        {stats!.high_severity_count} high-severity alert{stats!.high_severity_count !== 1 ? 's' : ''} require immediate triage
                    </p>
                </motion.div>
            )}

            {/* ── KPI row ──────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard
                    label="Alerts Today"
                    value={stats?.total_today ?? 0}
                    icon={Bell}
                    color="violet"
                    accent
                />
                <StatCard
                    label="High Severity"
                    value={stats?.high_severity_count ?? 0}
                    icon={ShieldAlert}
                    color="red"
                    pulse={criticalOn}
                    accent
                />
                <StatCard
                    label="Anomalies"
                    value={stats?.anomaly_count ?? 0}
                    icon={AlertTriangle}
                    color="amber"
                    accent
                />
                <StatCard
                    label="Open Cases"
                    value={stats?.open_count ?? 0}
                    icon={Activity}
                    color="cyan"
                    accent
                />
            </div>

            {/* ── Status mini-row ──────────────────────────────────────── */}
            <div className="grid grid-cols-3 gap-3">
                {[
                    { label: 'Open', value: stats?.open_count, color: '#60a5fa', icon: Bell },
                    { label: 'Investigating', value: stats?.investigating_count, color: '#fbbf24', icon: Clock },
                    { label: 'Closed', value: stats?.closed_count, color: '#34d399', icon: CheckCircle2 },
                ].map(({ label, value, color, icon: Icon }) => (
                    <div key={label} className="rounded-md border p-3 flex items-center gap-3"
                        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
                        <Icon size={14} style={{ color }} />
                        <div>
                            <p className="text-[20px] font-bold tabular-nums leading-tight" style={{ color }}>{value ?? '—'}</p>
                            <p className="label-xs mt-0.5">{label}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Charts row (asymmetric 8+4 col) ─────────────────────── */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">

                {/* Area chart — 8 cols */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.28 }}
                    className="rounded-md border p-4 lg:col-span-8"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}
                >
                    <SectionLabel>Alert Volume (24 h)</SectionLabel>
                    <ResponsiveContainer width="100%" height={160}>
                        <AreaChart data={alertsOverTime.map(d => ({ ...d, hour: fmtHour(d.hour) }))}>
                            <defs>
                                <linearGradient id="aG" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6d28d9" stopOpacity={0.25} />
                                    <stop offset="95%" stopColor="#6d28d9" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
                            <XAxis dataKey="hour" tick={{ fill: '#4a4a6a', fontSize: 9 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                            <YAxis tick={{ fill: '#4a4a6a', fontSize: 9 }} axisLine={false} tickLine={false} width={24} />
                            <Tooltip {...CHART_STYLE} />
                            <Area
                                type="monotone"
                                dataKey="count"
                                stroke="#7c3aed"
                                strokeWidth={1.5}
                                fill="url(#aG)"
                                dot={false}
                                activeDot={{ r: 3, fill: '#8b5cf6' }}
                                animationDuration={400}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </motion.div>

                {/* Severity donut — 4 cols */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.28, delay: 0.05 }}
                    className="rounded-md border p-4 lg:col-span-4"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}
                >
                    <SectionLabel>Severity Split</SectionLabel>
                    {severityDist.length > 0 ? (
                        <>
                            <ResponsiveContainer width="100%" height={110}>
                                <PieChart>
                                    <Pie
                                        data={severityDist}
                                        dataKey="count"
                                        nameKey="severity"
                                        cx="50%" cy="50%"
                                        innerRadius={30} outerRadius={50}
                                        paddingAngle={2}
                                        animationDuration={500}
                                    >
                                        {severityDist.map(e => (
                                            <Cell key={e.severity} fill={SEV_COLORS[e.severity] ?? '#6b7280'} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={CHART_STYLE.contentStyle} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="mt-2 space-y-1">
                                {severityDist.map(d => (
                                    <div key={d.severity} className="flex items-center justify-between">
                                        <div className="flex items-center gap-1.5">
                                            <span className="h-1.5 w-1.5 rounded-full" style={{ background: SEV_COLORS[d.severity] }} />
                                            <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{d.severity}</span>
                                        </div>
                                        <span className="font-mono text-[10px] font-semibold text-white">{d.count}</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <p className="label-sm py-8 text-center">No data</p>
                    )}
                </motion.div>
            </div>

            {/* ── Bottom row: Top IPs + (admin: bar chart / analyst: none) ── */}
            <div className={`grid grid-cols-1 gap-4 ${isAdmin ? 'lg:grid-cols-12' : ''}`}>

                {/* Top Source IPs */}
                <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: 0.08 }}
                    className="rounded-md border p-4 lg:col-span-5"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}
                >
                    <SectionLabel>Top Source IPs</SectionLabel>
                    {topIPs.length === 0 ? (
                        <p className="label-sm py-6 text-center">No data yet</p>
                    ) : (
                        <div className="space-y-2">
                            {topIPs.map((ip, i) => {
                                const max = topIPs[0]?.count || 1;
                                const pct = Math.round((ip.count / max) * 100);
                                return (
                                    <div key={ip.source_ip} className="flex items-center gap-2.5">
                                        <span className="w-4 text-right text-[9px]" style={{ color: 'var(--text-muted)' }}>{i + 1}</span>
                                        <span className="w-28 shrink-0 font-mono text-[10px] text-cyan-500">{ip.source_ip}</span>
                                        <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'var(--bg-raised)' }}>
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${pct}%` }}
                                                transition={{ duration: 0.35, ease: 'easeOut', delay: i * 0.03 }}
                                                className="h-full rounded-full"
                                                style={{ background: 'rgba(109,40,217,0.7)' }}
                                            />
                                        </div>
                                        <span className="w-7 text-right font-mono text-[10px] font-semibold text-white">{ip.count}</span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </motion.div>

                {/* Admin-only: Bar chart of event type volume */}
                {isAdmin && (
                    <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: 0.12 }}
                        className="rounded-md border p-4 lg:col-span-7"
                        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}
                    >
                        <SectionLabel>Alert Distribution — Top IPs</SectionLabel>
                        <ResponsiveContainer width="100%" height={140}>
                            <BarChart data={topIPs.slice(0, 6)} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
                                <XAxis dataKey="source_ip" tick={{ fill: '#4a4a6a', fontSize: 8 }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fill: '#4a4a6a', fontSize: 9 }} axisLine={false} tickLine={false} />
                                <Tooltip {...CHART_STYLE} />
                                <Bar dataKey="count" fill="rgba(109,40,217,0.6)" radius={[3, 3, 0, 0]} animationDuration={400} />
                            </BarChart>
                        </ResponsiveContainer>
                    </motion.div>
                )}
            </div>

            {/* ── Recent Alerts table ───────────────────────────────────── */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.22, delay: 0.1 }}
                className="rounded-md border"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}
            >
                <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
                    <SectionLabel>Recent Alerts</SectionLabel>
                    <div className="flex items-center gap-1.5">
                        <TrendingUp size={11} style={{ color: 'var(--text-muted)' }} />
                        <span className="label-xs">{recentAlerts.length} shown</span>
                    </div>
                </div>
                <AlertsTable alerts={recentAlerts} isLoading={isLoading} compact />
            </motion.div>
        </div>
    );
}
