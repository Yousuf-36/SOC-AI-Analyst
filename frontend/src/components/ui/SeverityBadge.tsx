/**
 * SeverityBadge — compact badge + left border utility
 * severity prop controls both the text badge and the sev-border-* utility class.
 */
import clsx from 'clsx';
import type { AlertSeverity } from '../../types';

const CONFIG: Record<AlertSeverity, { label: string; classes: string }> = {
    Low: { label: 'LOW', classes: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/25' },
    Medium: { label: 'MED', classes: 'text-amber-500  bg-amber-500/10  border-amber-500/25' },
    High: { label: 'HIGH', classes: 'text-orange-500 bg-orange-500/10 border-orange-500/25' },
    Critical: { label: 'CRIT', classes: 'text-red-500    bg-red-500/10    border-red-500/25' },
};

interface SeverityBadgeProps {
    severity?: AlertSeverity | string | null;
    size?: 'sm' | 'md';
}

export function SeverityBadge({ severity, size = 'md' }: SeverityBadgeProps) {
    const cfg = CONFIG[severity as AlertSeverity] ?? {
        label: severity?.toUpperCase() ?? '—',
        classes: 'text-slate-500 bg-slate-500/10 border-slate-500/25',
    };

    return (
        <span className={clsx(
            'inline-flex items-center font-mono font-bold border rounded-sm',
            cfg.classes,
            size === 'sm' ? 'text-[8px] px-1.5 py-0.5 tracking-widest' : 'text-[9px] px-2 py-0.5 tracking-widest'
        )}>
            {cfg.label}
        </span>
    );
}

/** Returns the CSS class for a severity left-border. */
export function severityBorderClass(severity?: string | null): string {
    const map: Record<string, string> = {
        Critical: 'sev-border-critical',
        High: 'sev-border-high',
        Medium: 'sev-border-medium',
        Low: 'sev-border-low',
    };
    return map[severity ?? ''] ?? 'sev-border-unknown';
}
