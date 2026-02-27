/**
 * AnalystDashboard.tsx
 * Operational threat-handling page for analyst role.
 *
 * Layout: 12-column — Left 7 (alert triage) | Right 5 (investigation panel)
 * Features:
 *  - Severity filter chips
 *  - Compact alert table with left-border severity indicator
 *  - "Take Ownership" action
 *  - Right panel: alert detail, status dropdown, analyst notes
 *  - High severity pulse animation
 */
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Search, SlidersHorizontal, X, AlertTriangle,
    ChevronRight, Loader2, Save, CheckCircle2,
    Crosshair, Network, Brain, Shield, User, Clock, RefreshCw
} from 'lucide-react';
import { alertsApi } from '../../services/api';
import type { Alert, AlertListResponse, AlertStatus } from '../../types';
import clsx from 'clsx';

/* ── Theme-aware helpers ─────────────────────────────────────────── */
const SEV_CONFIG = {
    Critical: { color: '#F87171', bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.25)', label: 'CRIT' },
    High: { color: '#F87171', bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.2)', label: 'HIGH' },
    Medium: { color: '#FBBF24', bg: 'rgba(251,191,36,0.08)', border: 'rgba(251,191,36,0.2)', label: 'MED' },
    Low: { color: '#60A5FA', bg: 'rgba(96,165,250,0.08)', border: 'rgba(96,165,250,0.2)', label: 'LOW' },
};

const STATUS_OPTIONS: AlertStatus[] = ['Open', 'Investigating', 'Closed'];

function SeverityBadge({ sev }: { sev?: string | null }) {
    const cfg = SEV_CONFIG[sev as keyof typeof SEV_CONFIG] ?? { color: '#4B5563', bg: 'transparent', border: '#374151', label: sev?.toUpperCase() ?? '—' };
    const isHigh = sev === 'Critical' || sev === 'High';
    return (
        <span
            className="inline-flex items-center gap-1 font-mono text-[8px] font-bold uppercase tracking-widest rounded-sm px-1.5 py-0.5 border"
            style={{ color: cfg.color, background: cfg.bg, borderColor: cfg.border }}
        >
            {isHigh && <span className="h-1.5 w-1.5 rounded-full" style={{ background: cfg.color, animation: 'analyst-pulse 1.6s ease-in-out infinite' }} />}
            {cfg.label}
        </span>
    );
}

function StatusBadge({ status }: { status: string }) {
    const c: Record<string, string> = {
        Open: '#60A5FA', Investigating: '#FBBF24', Closed: '#4B5563',
    };
    const isPulsing = status === 'Investigating';
    return (
        <span className="inline-flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-widest rounded-sm px-1.5 py-0.5"
            style={{ color: c[status] ?? '#4B5563', background: `${c[status] ?? '#4B5563'}12`, border: `1px solid ${c[status] ?? '#4B5563'}28` }}>
            <span className="h-1 w-1 rounded-full"
                style={{ background: c[status] ?? '#4B5563', animation: isPulsing ? 'analyst-pulse 1.8s ease-in-out infinite' : 'none' }} />
            {status}
        </span>
    );
}

function relTime(ts: string): string {
    const s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
    if (s < 60) return `${s}s`;
    if (s < 3600) return `${Math.floor(s / 60)}m`;
    return `${Math.floor(s / 3600)}h`;
}

const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
const PAGE_SIZE = 25;

/* ─────────────────────────────────────────────────── */
export default function AnalystDashboard() {
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState<Alert | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saveOk, setSaveOk] = useState(false);

    const [sevFilter, setSevFilter] = useState('');
    const [statFilter, setStatFilter] = useState('Open');
    const [search, setSearch] = useState('');
    const [notes, setNotes] = useState('');
    const [newStatus, setNewStatus] = useState<AlertStatus>('Open');

    const fetchAlerts = useCallback(async () => {
        setLoading(true);
        try {
            const res = await alertsApi.list({
                page,
                page_size: PAGE_SIZE,
                severity: sevFilter || undefined,
                status: statFilter || undefined,
                event_type: search || undefined,
            });
            const data: AlertListResponse = res.data;
            setAlerts(data.items);
            setTotal(data.total);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [page, sevFilter, statFilter, search]);

    useEffect(() => { fetchAlerts(); const iv = setInterval(fetchAlerts, 25000); return () => clearInterval(iv); }, [fetchAlerts]);

    const selectAlert = (a: Alert) => {
        setSelected(a);
        setNotes(a.analyst_notes ?? '');
        setNewStatus(a.status);
    };

    const handleSave = async () => {
        if (!selected) return;
        setIsSaving(true);
        try {
            const res = await alertsApi.update(selected.id, { status: newStatus, analyst_notes: notes });
            setSelected(res.data);
            setSaveOk(true);
            setTimeout(() => setSaveOk(false), 2500);
            fetchAlerts();
        } catch (e) { console.error(e); }
        finally { setIsSaving(false); }
    };

    const handleTakeOwnership = async () => {
        if (!selected) return;
        const res = await alertsApi.update(selected.id, { status: 'Investigating' });
        setSelected(res.data);
        setNewStatus('Investigating');
        fetchAlerts();
    };

    const totalPages = Math.ceil(total / PAGE_SIZE);

    return (
        <div className="flex h-[calc(100vh-32px)] overflow-hidden">
            {/* ═══ LEFT: Alert Triage Queue (7 columns) ═══ */}
            <div className="flex flex-1 flex-col min-w-0 overflow-hidden border-r"
                style={{ borderColor: 'var(--t-border)' }}>

                {/* Filter bar */}
                <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 shrink-0"
                    style={{ borderBottom: '1px solid var(--t-border)', background: 'rgba(0,0,0,0.2)' }}>
                    <SlidersHorizontal size={11} style={{ color: 'var(--t-text-muted)' }} />

                    {/* Search */}
                    <div className="relative">
                        <Search size={10} className="absolute left-2.5 top-1/2 -translate-y-1/2"
                            style={{ color: 'var(--t-text-muted)' }} />
                        <input
                            type="text"
                            placeholder="Event type…"
                            value={search}
                            onChange={e => { setSearch(e.target.value); setPage(1); }}
                            className="rounded py-1.5 pl-7 pr-3 text-[11px] text-white placeholder-[#4B5563] focus:outline-none"
                            style={{
                                background: 'var(--t-bg-raised)',
                                border: '1px solid var(--t-border)',
                                width: '130px',
                            }}
                        />
                    </div>

                    {/* Severity chips */}
                    {SEVERITIES.map(s => {
                        const cfg = SEV_CONFIG[s as keyof typeof SEV_CONFIG];
                        const active = sevFilter === s;
                        return (
                            <button key={s}
                                onClick={() => { setSevFilter(active ? '' : s); setPage(1); }}
                                className="rounded px-2 py-1 text-[8px] font-bold uppercase tracking-widest border transition-all duration-150"
                                style={{
                                    color: active ? cfg.color : 'var(--t-text-muted)',
                                    background: active ? cfg.bg : 'transparent',
                                    borderColor: active ? cfg.border : 'var(--t-border)',
                                }}>
                                {s}
                            </button>
                        );
                    })}

                    {/* Status filter */}
                    <select
                        value={statFilter}
                        onChange={e => { setStatFilter(e.target.value); setPage(1); }}
                        className="rounded py-1.5 px-2 text-[11px] text-white focus:outline-none"
                        style={{
                            background: 'var(--t-bg-raised)',
                            border: '1px solid var(--t-border)',
                        }}
                    >
                        <option value="">All Statuses</option>
                        {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>

                    {(sevFilter || search) && (
                        <button onClick={() => { setSevFilter(''); setSearch(''); setPage(1); }}
                            className="flex items-center gap-1 text-[10px] transition-colors duration-150"
                            style={{ color: 'var(--t-text-muted)' }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = '#f87171')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--t-text-muted)')}>
                            <X size={10} /> Clear
                        </button>
                    )}

                    <div className="ml-auto flex items-center gap-3">
                        <span className="text-[10px]" style={{ color: 'var(--t-text-muted)' }}>{total} alerts</span>
                        <button onClick={fetchAlerts}
                            className="flex items-center gap-1 rounded px-2 py-1 text-[10px] transition-colors duration-150"
                            style={{ color: 'var(--t-text-muted)', border: '1px solid var(--t-border)' }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--t-text-primary)')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--t-text-muted)')}>
                            <RefreshCw size={10} className={loading ? 'animate-spin' : ''} /> Refresh
                        </button>
                    </div>
                </div>

                {/* Table header */}
                <div className="grid gap-0 px-4 py-2 text-[9px] font-semibold uppercase tracking-widest shrink-0"
                    style={{
                        gridTemplateColumns: '32px 1fr 100px 60px 70px 60px 60px',
                        borderBottom: '1px solid var(--t-border)',
                        color: 'var(--t-text-muted)',
                        background: 'rgba(0,0,0,0.15)',
                    }}>
                    <span>#</span>
                    <span>Event</span>
                    <span>Source IP</span>
                    <span>Sev</span>
                    <span>Status</span>
                    <span>Anom</span>
                    <span>Time</span>
                </div>

                {/* Table body */}
                <div className="flex-1 overflow-y-auto">
                    {loading ? (
                        <div className="flex h-32 items-center justify-center">
                            <Loader2 size={18} className="animate-spin" style={{ color: '#F59E0B' }} />
                        </div>
                    ) : alerts.length === 0 ? (
                        <div className="flex h-32 flex-col items-center justify-center gap-2">
                            <AlertTriangle size={18} style={{ color: 'var(--t-text-muted)' }} />
                            <p className="text-[11px]" style={{ color: 'var(--t-text-muted)' }}>No alerts match filters</p>
                        </div>
                    ) : (
                        <AnimatePresence initial={false}>
                            {alerts.map((a, idx) => {
                                const isActive = selected?.id === a.id;
                                const cfg = SEV_CONFIG[a.predicted_severity as keyof typeof SEV_CONFIG];
                                return (
                                    <motion.div
                                        key={a.id}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ delay: idx * 0.015, duration: 0.12 }}
                                        onClick={() => selectAlert(a)}
                                        className="cursor-pointer grid gap-0 px-4 py-2.5 transition-all duration-100"
                                        style={{
                                            gridTemplateColumns: '32px 1fr 100px 60px 70px 60px 60px',
                                            borderBottom: '1px solid var(--t-border-faint)',
                                            borderLeft: `2px solid ${cfg?.color ?? 'var(--t-border)'}`,
                                            background: isActive
                                                ? 'rgba(245,158,11,0.07)'
                                                : a.is_anomaly ? 'rgba(248,113,113,0.03)' : 'transparent',
                                        }}
                                        onMouseEnter={e => {
                                            if (!isActive) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)';
                                        }}
                                        onMouseLeave={e => {
                                            if (!isActive) (e.currentTarget as HTMLElement).style.background =
                                                a.is_anomaly ? 'rgba(248,113,113,0.03)' : 'transparent';
                                        }}
                                    >
                                        <span className="font-mono text-[9px]" style={{ color: 'var(--t-text-muted)' }}>#{a.id}</span>
                                        <span className="truncate text-[11px] font-medium pr-2" style={{ color: 'var(--t-text-primary)' }}>{a.event_type}</span>
                                        <span className="font-mono text-[10px]" style={{ color: '#60A5FA' }}>{a.source_ip}</span>
                                        <span><SeverityBadge sev={a.predicted_severity} /></span>
                                        <span><StatusBadge status={a.status} /></span>
                                        <span>{a.is_anomaly
                                            ? <AlertTriangle size={11} style={{ color: '#F87171' }} />
                                            : <span style={{ color: 'var(--t-text-muted)' }}>—</span>}
                                        </span>
                                        <span className="font-mono text-[10px]" style={{ color: 'var(--t-text-muted)' }}>{relTime(a.created_at)}</span>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    )}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-4 py-2 shrink-0"
                        style={{ borderTop: '1px solid var(--t-border)' }}>
                        <span className="text-[10px]" style={{ color: 'var(--t-text-muted)' }}>
                            Page {page} of {totalPages}
                        </span>
                        <div className="flex gap-1">
                            {[
                                { label: '←', disabled: page <= 1, onClick: () => setPage(p => p - 1) },
                                { label: '→', disabled: page >= totalPages, onClick: () => setPage(p => p + 1) },
                            ].map(({ label, disabled, onClick }) => (
                                <button key={label} onClick={onClick} disabled={disabled}
                                    className="rounded px-2.5 py-1 text-[11px] font-semibold transition-colors duration-100 disabled:opacity-30"
                                    style={{
                                        color: 'var(--t-text-secondary)',
                                        border: '1px solid var(--t-border)',
                                        background: 'var(--t-bg-surface)',
                                    }}>
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* ═══ RIGHT: Investigation Panel (5 columns) ═══ */}
            <motion.div
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="hidden lg:flex lg:flex-col shrink-0 overflow-y-auto"
                style={{
                    width: '340px',
                    background: 'var(--t-bg-surface)',
                    borderLeft: '1px solid var(--t-border)',
                }}
            >
                {!selected ? (
                    /* Empty state */
                    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full"
                            style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.15)' }}>
                            <Crosshair size={22} style={{ color: 'rgba(245,158,11,0.4)' }} />
                        </div>
                        <p className="text-[13px] font-semibold" style={{ color: 'var(--t-text-secondary)' }}>
                            Select an alert to investigate
                        </p>
                        <p className="text-[11px]" style={{ color: 'var(--t-text-muted)' }}>
                            Click any row in the triage queue
                        </p>
                    </div>
                ) : (
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={selected.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18 }}
                            className="flex flex-col h-full"
                        >
                            {/* Panel header */}
                            <div className="px-4 py-3 shrink-0"
                                style={{
                                    borderBottom: '1px solid var(--t-border)',
                                    borderLeft: `3px solid ${SEV_CONFIG[selected.predicted_severity as keyof typeof SEV_CONFIG]?.color ?? 'var(--t-border)'}`,
                                }}>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-mono text-[9px]" style={{ color: 'var(--t-text-muted)' }}>
                                        #{selected.id}
                                    </span>
                                    <SeverityBadge sev={selected.predicted_severity} />
                                    {selected.is_anomaly && (
                                        <span className="inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-widest"
                                            style={{ color: '#F87171', background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)' }}>
                                            <AlertTriangle size={8} /> Anomaly
                                        </span>
                                    )}
                                </div>
                                <p className="text-[13px] font-bold" style={{ color: 'var(--t-text-primary)' }}>
                                    {selected.event_type}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1 text-[9px]" style={{ color: 'var(--t-text-muted)' }}>
                                    <Clock size={9} />
                                    {new Date(selected.created_at).toLocaleString()}
                                </p>
                            </div>

                            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">

                                {/* Network info */}
                                <div>
                                    <p className="mb-2 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-widest"
                                        style={{ color: 'var(--t-text-muted)' }}>
                                        <Network size={10} /> Network
                                    </p>
                                    <div className="grid grid-cols-2 gap-2">
                                        {[
                                            { l: 'Source IP', v: selected.source_ip, mono: true },
                                            { l: 'Dest IP', v: selected.destination_ip, mono: true },
                                            { l: 'Port', v: String(selected.port ?? 'N/A'), mono: false },
                                            { l: 'Confidence', v: selected.confidence_score ? `${(selected.confidence_score * 100).toFixed(1)}%` : 'N/A', mono: false },
                                        ].map(({ l, v, mono }) => (
                                            <div key={l} className="rounded p-2"
                                                style={{ background: 'var(--t-bg-raised)', border: '1px solid var(--t-border-faint)' }}>
                                                <p className="text-[9px] uppercase tracking-wider mb-0.5"
                                                    style={{ color: 'var(--t-text-muted)' }}>{l}</p>
                                                <p className={clsx('text-[11px] font-semibold', mono && 'font-mono')}
                                                    style={{ color: mono ? '#60A5FA' : 'var(--t-text-primary)' }}>{v}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* AI threat summary */}
                                {selected.threat_summary && (
                                    <div>
                                        <p className="mb-2 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-widest"
                                            style={{ color: 'var(--t-text-muted)' }}>
                                            <Brain size={10} /> Threat Summary
                                        </p>
                                        <p className="rounded p-2.5 text-[11px] leading-relaxed"
                                            style={{
                                                background: 'var(--t-bg-raised)',
                                                border: '1px solid var(--t-border-faint)',
                                                color: 'var(--t-text-secondary)',
                                            }}>
                                            {selected.threat_summary}
                                        </p>
                                    </div>
                                )}

                                {/* Recommended actions */}
                                {selected.recommended_action && (
                                    <div>
                                        <p className="mb-2 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-widest"
                                            style={{ color: 'var(--t-text-muted)' }}>
                                            <Shield size={10} /> Actions
                                        </p>
                                        <div className="space-y-1">
                                            {selected.recommended_action.split('\n').filter(Boolean).map((line, i) => (
                                                <div key={i} className="flex items-start gap-2">
                                                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded text-[8px] font-bold"
                                                        style={{ background: 'rgba(245,158,11,0.12)', color: '#F59E0B' }}>
                                                        {i + 1}
                                                    </span>
                                                    <p className="text-[10px] leading-relaxed" style={{ color: 'var(--t-text-secondary)' }}>
                                                        {line.replace(/^\d+\.\s*/, '')}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* ── Analyst actions ── */}
                                <div className="rounded-md p-3 space-y-3"
                                    style={{ background: 'var(--t-bg-raised)', border: '1px solid var(--t-border-faint)' }}>
                                    <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-widest"
                                        style={{ color: 'var(--t-text-muted)' }}>
                                        <User size={10} /> Analyst Actions
                                    </p>

                                    {/* Take ownership button */}
                                    {selected.status === 'Open' && (
                                        <button
                                            onClick={handleTakeOwnership}
                                            className="w-full flex items-center justify-center gap-2 rounded py-2 text-[11px] font-semibold transition-all duration-150"
                                            style={{
                                                background: 'rgba(245,158,11,0.12)',
                                                border: '1px solid rgba(245,158,11,0.25)',
                                                color: '#F59E0B',
                                            }}
                                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = 'rgba(245,158,11,0.18)')}
                                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = 'rgba(245,158,11,0.12)')}
                                        >
                                            <Crosshair size={12} /> Take Ownership
                                        </button>
                                    )}

                                    {/* Status dropdown */}
                                    <div>
                                        <p className="mb-1.5 text-[9px] uppercase tracking-wider"
                                            style={{ color: 'var(--t-text-muted)' }}>Update Status</p>
                                        <div className="flex gap-1.5">
                                            {STATUS_OPTIONS.map(s => (
                                                <button key={s}
                                                    onClick={() => setNewStatus(s)}
                                                    className="flex-1 rounded py-1.5 text-[9px] font-semibold uppercase tracking-wider border transition-all duration-120"
                                                    style={{
                                                        background: newStatus === s ? 'rgba(245,158,11,0.15)' : 'transparent',
                                                        borderColor: newStatus === s ? 'rgba(245,158,11,0.35)' : 'var(--t-border)',
                                                        color: newStatus === s ? '#F59E0B' : 'var(--t-text-muted)',
                                                    }}>
                                                    {s}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Notes */}
                                    <div>
                                        <p className="mb-1.5 text-[9px] uppercase tracking-wider"
                                            style={{ color: 'var(--t-text-muted)' }}>Investigation Notes</p>
                                        <textarea
                                            value={notes}
                                            onChange={e => setNotes(e.target.value)}
                                            placeholder="Add your triage notes…"
                                            rows={4}
                                            className="w-full resize-none rounded p-2.5 text-[11px] leading-relaxed focus:outline-none"
                                            style={{
                                                background: 'var(--t-bg-surface)',
                                                border: '1px solid var(--t-border)',
                                                color: 'var(--t-text-primary)',
                                            }}
                                        />
                                    </div>

                                    {/* Save */}
                                    <button
                                        onClick={handleSave}
                                        disabled={isSaving}
                                        className="w-full flex items-center justify-center gap-2 rounded py-2 text-[11px] font-semibold transition-all duration-150"
                                        style={{
                                            background: saveOk
                                                ? 'rgba(34,197,94,0.12)'
                                                : 'rgba(245,158,11,0.9)',
                                            color: saveOk ? '#22c55e' : '#000',
                                            border: saveOk ? '1px solid rgba(34,197,94,0.25)' : 'none',
                                            opacity: isSaving ? 0.6 : 1,
                                        }}
                                    >
                                        {isSaving ? <Loader2 size={12} className="animate-spin" />
                                            : saveOk ? <CheckCircle2 size={12} />
                                                : <Save size={12} />}
                                        {isSaving ? 'Saving…' : saveOk ? 'Saved' : 'Save Changes'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </AnimatePresence>
                )}
            </motion.div>
        </div>
    );
}
