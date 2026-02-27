/**
 * AnalystAlerts & AnalystIngest — re-exports adapted for analyst routing.
 * Uses the existing AlertsPage and IngestPage under the analyst layout.
 */
export { default as AnalystAlertsPage } from '../AlertsPage';
export { default as AnalystIngestPage } from '../IngestPage';

// Stub for Hunt page
import { Search } from 'lucide-react';
import { motion } from 'framer-motion';
export function HuntPage() {
    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="flex h-full min-h-[60vh] flex-col items-center justify-center gap-4 p-8"
        >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl"
                style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}>
                <Search size={26} style={{ color: '#F59E0B' }} />
            </div>
            <div className="text-center">
                <p className="text-[18px] font-bold" style={{ color: 'var(--t-text-primary)' }}>Threat Hunt</p>
                <p className="mt-1 text-[12px]" style={{ color: 'var(--t-text-muted)' }}>
                    Proactive hunt workflows — IP correlation, event cross-referencing, and IOC matching
                </p>
            </div>
            <span className="rounded px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest"
                style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.18)', color: '#F59E0B' }}>
                Coming in next sprint
            </span>
        </motion.div>
    );
}
