/**
 * AdminSidebar.tsx
 * Fixed left sidebar for admin role.
 * Deep blue, infrastructure theme. Framer Motion slide-in.
 */
import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
    LayoutDashboard, Activity, Users, FileText,
    Shield, Server, LogOut, Database, Cpu
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import clsx from 'clsx';

const NAV_ITEMS = [
    { group: 'Overview', items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
    {
        group: 'Infrastructure', items: [
            { to: '/admin/api-health', label: 'API Health', icon: Server },
            { to: '/admin/database', label: 'Database', icon: Database },
            { to: '/admin/ml-engine', label: 'ML Engine', icon: Cpu },
        ]
    },
    {
        group: 'Access', items: [
            { to: '/admin/users', label: 'Users', icon: Users },
            { to: '/admin/audit', label: 'Audit Logs', icon: FileText },
        ]
    },
];

export function AdminSidebar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    return (
        <motion.aside
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed inset-y-0 left-0 z-40 flex flex-col"
            style={{
                width: 'var(--t-sidebar-width)',
                background: 'var(--t-bg-surface)',
                borderRight: '1px solid var(--t-border)',
            }}
        >
            {/* Brand */}
            <div className="flex items-center gap-2.5 px-4 py-4"
                style={{ borderBottom: '1px solid var(--t-border)' }}>
                <div className="flex h-7 w-7 items-center justify-center rounded"
                    style={{ background: 'rgba(37,99,235,0.25)', border: '1px solid rgba(37,99,235,0.4)' }}>
                    <Shield size={14} style={{ color: '#60A5FA' }} />
                </div>
                <div>
                    <p className="text-[13px] font-bold leading-tight tracking-tight"
                        style={{ color: 'var(--t-text-primary)' }}>SOC Control</p>
                    <p className="text-[9px] font-semibold uppercase tracking-widest"
                        style={{ color: 'var(--t-text-muted)' }}>Admin Operations</p>
                </div>
            </div>

            {/* Role tag */}
            <div className="mx-3 mt-3 rounded px-2.5 py-1.5 flex items-center justify-between"
                style={{ background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.2)' }}>
                <span className="text-[9px] font-semibold uppercase tracking-widest"
                    style={{ color: 'var(--t-text-muted)' }}>Mode</span>
                <span className="text-[9px] font-bold uppercase tracking-widest"
                    style={{ color: '#60A5FA' }}>Administrator</span>
            </div>

            {/* Nav */}
            <nav className="mt-4 flex-1 overflow-y-auto px-2 space-y-5">
                {NAV_ITEMS.map(({ group, items }) => (
                    <div key={group}>
                        <p className="mb-1.5 px-2 text-[9px] font-semibold uppercase tracking-widest"
                            style={{ color: 'var(--t-text-muted)' }}>
                            {group}
                        </p>
                        <div className="space-y-0.5">
                            {items.map(({ to, label, icon: Icon }) => (
                                <NavLink
                                    key={to}
                                    to={to}
                                    className={({ isActive }) => clsx(
                                        'group relative flex items-center gap-2.5 rounded px-3 py-2 text-[12px] font-medium transition-all duration-150',
                                        isActive
                                            ? 'text-white'
                                            : 'text-slate-500 hover:text-slate-200'
                                    )}
                                >
                                    {({ isActive }) => (
                                        <>
                                            {isActive && (
                                                <motion.div
                                                    layoutId="admin-nav-pill"
                                                    className="absolute inset-0 rounded"
                                                    style={{
                                                        background: 'rgba(37,99,235,0.15)',
                                                        border: '1px solid rgba(37,99,235,0.25)',
                                                    }}
                                                    transition={{ duration: 0.18, ease: 'easeOut' }}
                                                />
                                            )}
                                            {isActive && (
                                                <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r"
                                                    style={{ background: '#2563EB' }} />
                                            )}
                                            <Icon
                                                size={13}
                                                className="relative z-10 shrink-0"
                                                style={{ color: isActive ? '#60A5FA' : 'inherit' }}
                                            />
                                            <span className="relative z-10">{label}</span>
                                        </>
                                    )}
                                </NavLink>
                            ))}
                        </div>
                    </div>
                ))}
            </nav>

            {/* Activity indicator */}
            <div className="mx-3 mb-3 rounded px-2.5 py-2"
                style={{ background: 'var(--t-bg-raised)', border: '1px solid var(--t-border-faint)' }}>
                <div className="flex items-center gap-2">
                    <Activity size={11} style={{ color: '#22c55e' }} />
                    <span className="text-[10px] font-medium" style={{ color: 'var(--t-text-secondary)' }}>Systems Nominal</span>
                </div>
            </div>

            {/* User footer */}
            <div className="px-2 py-3" style={{ borderTop: '1px solid var(--t-border)' }}>
                <div className="mb-1 flex items-center gap-2 rounded px-2 py-2"
                    style={{ background: 'var(--t-bg-raised)' }}>
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded font-bold text-[10px] uppercase text-white"
                        style={{ background: '#1D4ED8' }}>
                        {user?.username?.[0] ?? 'A'}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-semibold"
                            style={{ color: 'var(--t-text-primary)' }}>{user?.username}</p>
                        <p className="text-[9px] uppercase tracking-widest"
                            style={{ color: 'var(--t-text-muted)' }}>Administrator</p>
                    </div>
                </div>
                <button
                    onClick={() => { logout(); navigate('/login'); }}
                    className="flex w-full items-center gap-2 rounded px-3 py-1.5 text-[11px] transition-colors duration-150"
                    style={{ color: 'var(--t-text-muted)' }}
                    onMouseEnter={e => {
                        (e.currentTarget as HTMLElement).style.color = '#f87171';
                        (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.08)';
                    }}
                    onMouseLeave={e => {
                        (e.currentTarget as HTMLElement).style.color = 'var(--t-text-muted)';
                        (e.currentTarget as HTMLElement).style.background = 'transparent';
                    }}
                >
                    <LogOut size={12} />
                    <span>Sign Out</span>
                </button>
            </div>
        </motion.aside>
    );
}
