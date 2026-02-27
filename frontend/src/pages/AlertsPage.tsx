/**
 * AlertsPage — enterprise alert feed with compact table and filter bar.
 */
import { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertsTable } from '../components/ui/AlertsTable';
import { alertsApi } from '../services/api';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { Alert, AlertListResponse } from '../types';
import clsx from 'clsx';

const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'Investigating', 'Closed'];

const inputCls = [
    'rounded px-2.5 py-1.5 text-[11px] font-medium text-white',
    'transition-colors duration-150 focus:outline-none',
    'placeholder-[#4a4a6a]',
].join(' ');

export default function AlertsPage() {
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);

    const [severity, setSeverity] = useState('');
    const [status, setStatus] = useState('');
    const [eventType, setEventType] = useState('');
    const pageSize = 20;

    const hasFilters = severity || status || eventType;

    const fetchAlerts = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await alertsApi.list({
                page, page_size: pageSize,
                severity: severity || undefined,
                status: status || undefined,
                event_type: eventType || undefined,
            });
            const data: AlertListResponse = res.data;
            setAlerts(data.items);
            setTotal(data.total);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, [page, severity, status, eventType]);

    useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

    const totalPages = Math.ceil(total / pageSize);
    const clearAll = () => { setSeverity(''); setStatus(''); setEventType(''); setPage(1); };

    return (
        <div className="p-5 space-y-4">

            {/* ── Header ── */}
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-[18px] font-bold tracking-tight text-white">Alert Feed</h1>
                    <p className="label-sm mt-0.5">{total.toLocaleString()} total alerts</p>
                </div>
            </div>

            {/* ── Filter bar ── */}
            <div className="flex flex-wrap items-center gap-2 rounded-md border px-3 py-2.5"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
                <SlidersHorizontal size={12} style={{ color: 'var(--text-muted)' }} />

                {/* Search */}
                <div className="relative">
                    <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                    <input
                        type="text"
                        placeholder="Event type…"
                        value={eventType}
                        onChange={e => { setEventType(e.target.value); setPage(1); }}
                        className={clsx(inputCls, 'pl-7 pr-2.5 w-36')}
                        style={{ background: 'var(--bg-raised)', border: '1px solid var(--border)' }}
                    />
                </div>

                {/* Severity chips */}
                <div className="flex items-center gap-1">
                    {SEVERITIES.map(s => (
                        <button
                            key={s}
                            onClick={() => { setSeverity(severity === s ? '' : s); setPage(1); }}
                            className={clsx(
                                'rounded px-2 py-1 text-[9px] font-bold uppercase tracking-widest transition-colors duration-150',
                                severity === s
                                    ? s === 'Critical' ? 'bg-red-600/30 text-red-400 border border-red-500/40'
                                        : s === 'High' ? 'bg-orange-600/20 text-orange-400 border border-orange-500/40'
                                            : s === 'Medium' ? 'bg-amber-600/20 text-amber-400 border border-amber-500/40'
                                                : 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/40'
                                    : 'border text-slate-600 hover:text-slate-300'
                            )}
                            style={severity !== s ? { borderColor: 'var(--border)' } : {}}
                        >
                            {s}
                        </button>
                    ))}
                </div>

                {/* Status select */}
                <select
                    value={status}
                    onChange={e => { setStatus(e.target.value); setPage(1); }}
                    className={clsx(inputCls, 'pr-6')}
                    style={{ background: 'var(--bg-raised)', border: '1px solid var(--border)' }}
                >
                    <option value="" style={{ background: '#0b0b13' }}>All Statuses</option>
                    {STATUSES.map(s => <option key={s} value={s} style={{ background: '#0b0b13' }}>{s}</option>)}
                </select>

                {/* Clear */}
                {hasFilters && (
                    <button
                        onClick={clearAll}
                        className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-red-400 transition-colors duration-150"
                    >
                        <X size={11} />
                        Clear
                    </button>
                )}
            </div>

            {/* ── Table ── */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="rounded-md border overflow-hidden"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}
            >
                <AlertsTable alerts={alerts} isLoading={isLoading} />
            </motion.div>

            {/* ── Pagination ── */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between">
                    <p className="label-sm">
                        Page {page} of {totalPages} · {total} results
                    </p>
                    <div className="flex gap-1.5">
                        <button
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page <= 1}
                            className="rounded px-3 py-1.5 text-[11px] font-medium text-slate-500 transition-colors hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                            style={{ border: '1px solid var(--border)', background: 'var(--bg-surface)' }}
                        >
                            Prev
                        </button>
                        <button
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                            disabled={page >= totalPages}
                            className="rounded px-3 py-1.5 text-[11px] font-medium text-slate-500 transition-colors hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                            style={{ border: '1px solid var(--border)', background: 'var(--bg-surface)' }}
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
