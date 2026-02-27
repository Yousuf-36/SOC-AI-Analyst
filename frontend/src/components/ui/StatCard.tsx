/**
 * StatCard — compact enterprise KPI card.
 * Uses counter animation via Framer Motion and left-accent border.
 */
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import clsx from 'clsx';

interface StatCardProps {
    label: string;
    value: number | string;
    icon: LucideIcon;
    sub?: string;
    color?: 'violet' | 'red' | 'amber' | 'cyan' | 'emerald' | 'slate';
    pulse?: boolean;
    accent?: boolean;     // left accent bar
}

const COLOR_MAP = {
    violet: { icon: 'text-violet-400', border: 'border-violet-500/20', iconBg: 'bg-violet-500/10' },
    red: { icon: 'text-red-400', border: 'border-red-500/20', iconBg: 'bg-red-500/10' },
    amber: { icon: 'text-amber-400', border: 'border-amber-500/20', iconBg: 'bg-amber-500/10' },
    cyan: { icon: 'text-cyan-400', border: 'border-cyan-500/20', iconBg: 'bg-cyan-500/10' },
    emerald: { icon: 'text-emerald-400', border: 'border-emerald-500/20', iconBg: 'bg-emerald-500/10' },
    slate: { icon: 'text-slate-400', border: 'border-slate-600/30', iconBg: 'bg-slate-700/30' },
};

/** Animated counter that counts up from 0 to target */
function AnimatedNumber({ value, className }: { value: number; className?: string }) {
    const [display, setDisplay] = useState(0);
    const rafRef = useRef<number>(0);

    useEffect(() => {
        if (typeof value !== 'number') return;
        const start = 0;
        const end = value;
        const dur = 280;
        const t0 = performance.now();

        const tick = (now: number) => {
            const p = Math.min((now - t0) / dur, 1);
            // ease-out cubic
            const eased = 1 - Math.pow(1 - p, 3);
            setDisplay(Math.round(start + (end - start) * eased));
            if (p < 1) rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafRef.current);
    }, [value]);

    return <span className={className}>{display}</span>;
}

export function StatCard({ label, value, icon: Icon, sub, color = 'violet', pulse = false, accent = false }: StatCardProps) {
    const c = COLOR_MAP[color];
    const isNumber = typeof value === 'number';

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className={clsx(
                'relative overflow-hidden rounded-md border p-4 transition-colors duration-150',
                c.border,
                pulse && 'border-red-500/30'
            )}
            style={{ background: 'var(--bg-surface)' }}
        >
            {/* Left accent bar */}
            {accent && (
                <span className={clsx(
                    'absolute left-0 top-0 h-full w-0.5 rounded-r',
                    pulse ? 'bg-red-500' : 'bg-violet-600/60'
                )} />
            )}

            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="label-xs mb-2">{label}</p>
                    <div className={clsx('value-lg tabular-nums leading-none', pulse && 'text-red-400')}>
                        {isNumber
                            ? <AnimatedNumber value={value} />
                            : value}
                    </div>
                    {sub && <p className="label-sm mt-1.5 truncate">{sub}</p>}
                </div>
                <div className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded', c.iconBg)}>
                    <Icon size={16} className={c.icon} />
                </div>
            </div>
        </motion.div>
    );
}
