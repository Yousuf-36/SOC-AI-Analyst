import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
    Shield, LayoutDashboard, Bell, PlusCircle, LogOut, Settings, Activity
} from 'lucide-react';
import { motion } from 'framer-motion';
import clsx from 'clsx';

const analystNav = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/alerts', label: 'Alert Feed', icon: Bell },
    { to: '/ingest', label: 'Ingest', icon: PlusCircle },
];

const adminNav = [
    { to: '/dashboard', label: 'Operations', icon: Activity },
    { to: '/alerts', label: 'Alert Feed', icon: Bell },
    { to: '/ingest', label: 'Ingest', icon: PlusCircle },
    { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
    const { user, logout, isAdmin } = useAuth();
    const navigate = useNavigate();
    const navItems = isAdmin ? adminNav : analystNav;

    return (
        <motion.aside
            initial={{ x: -16, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed left-0 top-0 z-40 flex h-screen flex-col"
            style={{ width: 'var(--sidebar-width)', background: 'var(--bg-surface)', borderRight: '1px solid var(--border)' }}
        >
            {/* ── Brand ── */}
            <div className="flex items-center gap-2.5 px-4 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
                <div className="flex h-7 w-7 items-center justify-center rounded bg-violet-700/80">
                    <Shield size={14} className="text-white" />
                </div>
                <div>
                    <p className="text-[13px] font-bold leading-tight tracking-tight text-white">SOC Analyst</p>
                    <p className="text-[9px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>AI Triage System</p>
                </div>
            </div>

            {/* ── Role pill ── */}
            <div className="mx-3 mt-3 flex items-center justify-between rounded px-2.5 py-1.5" style={{ background: 'var(--bg-raised)' }}>
                <span className="label-xs">Mode</span>
                <span className={clsx(
                    'rounded px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest',
                    isAdmin
                        ? 'bg-amber-500/15 text-amber-400 '
                        : 'bg-cyan-500/15 text-cyan-400'
                )}>
                    {isAdmin ? 'Admin' : 'Analyst'}
                </span>
            </div>

            {/* ── Nav ── */}
            <nav className="mt-4 flex-1 space-y-0.5 overflow-y-auto px-2">
                <p className="label-xs mb-2 px-2">Navigation</p>
                {navItems.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={({ isActive }) =>
                            clsx(
                                'group relative flex items-center gap-2.5 rounded px-3 py-2 text-[13px] font-medium transition-all duration-150',
                                isActive
                                    ? 'text-white'
                                    : 'text-slate-500 hover:text-slate-200'
                            )
                        }
                    >
                        {({ isActive }) => (
                            <>
                                {isActive && (
                                    <motion.div
                                        layoutId="sidebar-pill"
                                        className="absolute inset-0 rounded"
                                        style={{ background: 'var(--accent-dim)', border: '1px solid rgba(109,40,217,0.2)' }}
                                        transition={{ duration: 0.2, ease: 'easeOut' }}
                                    />
                                )}
                                {isActive && (
                                    <span className="absolute left-0 top-1/2 h-3.5 w-0.5 -translate-y-1/2 rounded-r bg-violet-500" />
                                )}
                                <Icon size={14} className={clsx('relative z-10 shrink-0', isActive ? 'text-violet-400' : 'text-slate-600 group-hover:text-slate-400')} />
                                <span className="relative z-10">{label}</span>
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            {/* ── User footer ── */}
            <div className="px-2 py-3" style={{ borderTop: '1px solid var(--border)' }}>
                <div className="mb-1 flex items-center gap-2.5 rounded px-2 py-2" style={{ background: 'var(--bg-raised)' }}>
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-700 text-[10px] font-bold text-white uppercase">
                        {user?.username?.[0] ?? 'U'}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-medium text-white">{user?.username}</p>
                        <p className="label-xs">{user?.email}</p>
                    </div>
                </div>
                <button
                    onClick={() => { logout(); navigate('/login'); }}
                    className="flex w-full items-center gap-2 rounded px-3 py-2 text-[12px] text-slate-500 transition-colors duration-150 hover:bg-red-500/10 hover:text-red-400"
                >
                    <LogOut size={13} />
                    <span>Sign out</span>
                </button>
            </div>
        </motion.aside>
    );
}
