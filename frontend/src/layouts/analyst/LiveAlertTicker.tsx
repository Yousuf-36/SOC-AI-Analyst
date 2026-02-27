/**
 * LiveAlertTicker.tsx
 * Scrolling horizontal ticker showing latest open high-severity alerts.
 * Analyst-only component. Amber accent.
 */
import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Radio, AlertTriangle } from 'lucide-react';
import { alertsApi } from '../../services/api';
import type { Alert, AlertListResponse } from '../../types';

function relTime(ts: string): string {
    const s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    return `${Math.floor(s / 3600)}h ago`;
}

const SEV_COLOR: Record<string, string> = {
    Critical: '#F87171',
    High: '#F87171',
    Medium: '#FBBF24',
    Low: '#60A5FA',
};

export function LiveAlertTicker() {
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
        const load = async () => {
            try {
                const res = await alertsApi.list({ page: 1, page_size: 30, status: 'Open' });
                const data: AlertListResponse = res.data;
                // Prioritise high & critical first
                const sorted = [...data.items].sort((a, b) => {
                    const order: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };
                    return (order[a.predicted_severity ?? ''] ?? 4) - (order[b.predicted_severity ?? ''] ?? 4);
                });
                setAlerts(sorted);
            } catch { /* silent */ }
        };
        load();
        const iv = setInterval(load, 20000);
        return () => clearInterval(iv);
    }, []);

    useEffect(() => {
        const iv = setInterval(() => setNow(Date.now()), 15000);
        return () => clearInterval(iv);
    }, []);

    const tickerItems = [...alerts, ...alerts]; // duplicate for infinite scroll feel

    return (
        <div
            className="flex items-center overflow-hidden"
            style={{
                height: '32px',
                background: 'rgba(0,0,0,0.4)',
                borderBottom: '1px solid rgba(245,158,11,0.15)',
            }}
        >
            {/* Label */}
            <div
                className="flex shrink-0 items-center gap-1.5 px-3"
                style={{
                    height: '100%',
                    background: 'rgba(245,158,11,0.12)',
                    borderRight: '1px solid rgba(245,158,11,0.2)',
                }}
            >
                <span className="h-1.5 w-1.5 rounded-full" style={{
                    background: '#F59E0B',
                    animation: 'analyst-pulse 1.5s ease-in-out infinite',
                }} />
                <Radio size={10} style={{ color: '#F59E0B' }} />
                <span className="text-[9px] font-bold uppercase tracking-widest whitespace-nowrap"
                    style={{ color: '#F59E0B' }}>
                    LIVE
                </span>
            </div>

            {/* Scrolling content */}
            <div className="relative flex-1 overflow-hidden" style={{ height: '100%' }}>
                {alerts.length === 0 ? (
                    <div className="flex h-full items-center px-4">
                        <span className="text-[10px]" style={{ color: 'var(--t-text-muted)' }}>
                            No open alerts at this time
                        </span>
                    </div>
                ) : (
                    <div
                        className="flex items-center gap-0 h-full"
                        style={{
                            animation: `ticker-scroll ${Math.max(20, alerts.length * 6)}s linear infinite`,
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {tickerItems.map((a, i) => (
                            <span
                                key={`${a.id}-${i}`}
                                className="inline-flex items-center gap-1.5 px-4"
                                style={{ borderRight: '1px solid var(--t-border-faint)' }}
                            >
                                {(a.predicted_severity === 'Critical' || a.predicted_severity === 'High') && (
                                    <AlertTriangle size={10} style={{ color: '#F87171' }} />
                                )}
                                <span className="text-[10px] font-semibold"
                                    style={{ color: SEV_COLOR[a.predicted_severity ?? ''] ?? '#9CA3AF' }}>
                                    [{a.predicted_severity ?? 'UNK'}]
                                </span>
                                <span className="text-[10px]" style={{ color: 'var(--t-text-primary)' }}>
                                    {a.event_type}
                                </span>
                                <span className="font-mono text-[9px]" style={{ color: '#60A5FA' }}>
                                    {a.source_ip}
                                </span>
                                <span className="text-[9px]" style={{ color: 'var(--t-text-muted)' }}>
                                    {relTime(a.created_at)}
                                </span>
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
