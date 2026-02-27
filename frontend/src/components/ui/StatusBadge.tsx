import clsx from 'clsx';
import type { AlertStatus } from '../../types';

const STATUS_CONFIG: Record<AlertStatus, { label: string; classes: string; dot: string }> = {
    Open: { label: 'Open', classes: 'text-sky-400 bg-sky-500/10 border-sky-500/25', dot: 'bg-sky-400' },
    Investigating: { label: 'Investigating', classes: 'text-amber-400 bg-amber-500/10 border-amber-500/25', dot: 'bg-amber-400 animate-pulse' },
    Closed: { label: 'Closed', classes: 'text-slate-500 bg-slate-700/20 border-slate-600/20', dot: 'bg-slate-500' },
};

interface StatusBadgeProps {
    status: AlertStatus | string;
    size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
    const cfg = STATUS_CONFIG[status as AlertStatus] ?? {
        label: status,
        classes: 'text-slate-400 bg-slate-400/10 border-slate-400/25',
        dot: 'bg-slate-400',
    };
    return (
        <span className={clsx(
            'inline-flex items-center gap-1.5 rounded-sm border font-medium',
            cfg.classes,
            size === 'sm'
                ? 'text-[8px] px-1.5 py-0.5 tracking-widest uppercase font-semibold'
                : 'text-[9px] px-2 py-0.5 tracking-widest uppercase font-semibold'
        )}>
            <span className={clsx('rounded-full', cfg.dot, size === 'sm' ? 'h-1 w-1' : 'h-1.5 w-1.5')} />
            {cfg.label}
        </span>
    );
}
