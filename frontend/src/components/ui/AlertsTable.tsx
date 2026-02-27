/**
 * AlertsTable — compact enterprise table with severity left-border
 * and hover state. High data density, ≤ 300ms transitions.
 */
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { SeverityBadge, severityBorderClass } from './SeverityBadge';
import { StatusBadge } from './StatusBadge';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import type { Alert } from '../../types';
import clsx from 'clsx';

interface AlertsTableProps {
    alerts: Alert[];
    isLoading?: boolean;
    compact?: boolean;
}

const COLS = [
    { key: 'id', label: '#', cls: 'w-10' },
    { key: 'event', label: 'Event', cls: 'min-w-[120px]' },
    { key: 'src', label: 'Source IP', cls: 'w-32' },
    { key: 'dst', label: 'Dest IP', cls: 'w-32 hidden lg:table-cell' },
    { key: 'port', label: 'Port', cls: 'w-14 hidden xl:table-cell' },
    { key: 'sev', label: 'Sev', cls: 'w-16' },
    { key: 'anom', label: 'Anom', cls: 'w-12 hidden md:table-cell' },
    { key: 'stat', label: 'Status', cls: 'w-24 hidden sm:table-cell' },
    { key: 'time', label: 'Time', cls: 'w-24 hidden lg:table-cell' },
    { key: 'nav', label: '', cls: 'w-6' },
];

function SkeletonRows({ n = 8 }: { n?: number }) {
    return (
        <>
            {Array.from({ length: n }).map((_, i) => (
                <tr key={i}>
                    {COLS.map(col => (
                        <td key={col.key} className={clsx('px-3 py-2', col.cls)}>
                            <div className="h-3 w-full animate-pulse rounded-sm" style={{ background: 'var(--bg-raised)' }} />
                        </td>
                    ))}
                </tr>
            ))}
        </>
    );
}

function relativeTime(ts: string): string {
    const secs = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
    if (secs < 60) return `${secs}s`;
    if (secs < 3600) return `${Math.floor(secs / 60)}m`;
    if (secs < 86400) return `${Math.floor(secs / 3600)}h`;
    return `${Math.floor(secs / 86400)}d`;
}

export function AlertsTable({ alerts, isLoading, compact = false }: AlertsTableProps) {
    const navigate = useNavigate();

    return (
        <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[12px]">
                <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                        {COLS.map(col => (
                            <th key={col.key}
                                className={clsx('px-3 py-2 text-left label-xs', col.cls)}>
                                {col.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {isLoading ? (
                        <SkeletonRows n={compact ? 5 : 8} />
                    ) : alerts.length === 0 ? (
                        <tr>
                            <td colSpan={COLS.length} className="py-12 text-center">
                                <AlertTriangle size={20} className="mx-auto mb-2 text-slate-700" />
                                <p className="label-sm">No alerts found</p>
                            </td>
                        </tr>
                    ) : (
                        <AnimatePresence initial={false}>
                            {alerts.map((alert, idx) => (
                                <motion.tr
                                    key={alert.id}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: idx * 0.02, duration: 0.15 }}
                                    onClick={() => navigate(`/alerts/${alert.id}`)}
                                    className={clsx(
                                        'tbl-row cursor-pointer group',
                                        severityBorderClass(alert.predicted_severity),
                                        alert.is_anomaly && 'bg-red-500/[0.04]',
                                    )}
                                    style={{ borderBottom: '1px solid var(--border-faint)' }}
                                >
                                    {/* ID */}
                                    <td className="px-3 py-2 w-10">
                                        <span className="font-mono text-[10px] text-slate-600">#{alert.id}</span>
                                    </td>
                                    {/* Event type */}
                                    <td className="px-3 py-2 min-w-[120px]">
                                        <span className="font-medium text-white leading-snug line-clamp-1">{alert.event_type}</span>
                                    </td>
                                    {/* Source IP */}
                                    <td className="px-3 py-2 w-32">
                                        <span className="font-mono text-cyan-500 text-[10px]">{alert.source_ip}</span>
                                    </td>
                                    {/* Dest IP */}
                                    <td className="px-3 py-2 w-32 hidden lg:table-cell">
                                        <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>{alert.destination_ip}</span>
                                    </td>
                                    {/* Port */}
                                    <td className="px-3 py-2 w-14 hidden xl:table-cell">
                                        <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>{alert.port ?? '—'}</span>
                                    </td>
                                    {/* Severity */}
                                    <td className="px-3 py-2 w-16">
                                        <SeverityBadge severity={alert.predicted_severity} size="sm" />
                                    </td>
                                    {/* Anomaly */}
                                    <td className="px-3 py-2 w-12 hidden md:table-cell">
                                        {alert.is_anomaly ? (
                                            <AlertTriangle size={11} className="text-red-500" />
                                        ) : (
                                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                                        )}
                                    </td>
                                    {/* Status */}
                                    <td className="px-3 py-2 w-24 hidden sm:table-cell">
                                        <StatusBadge status={alert.status} size="sm" />
                                    </td>
                                    {/* Time */}
                                    <td className="px-3 py-2 w-24 hidden lg:table-cell">
                                        <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                            {relativeTime(alert.created_at)}
                                        </span>
                                    </td>
                                    {/* Nav arrow */}
                                    <td className="px-3 py-2 w-6">
                                        <ChevronRight size={12} className="text-slate-700 group-hover:text-violet-400 transition-colors duration-150" />
                                    </td>
                                </motion.tr>
                            ))}
                        </AnimatePresence>
                    )}
                </tbody>
            </table>
        </div>
    );
}
