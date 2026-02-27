/**
 * AdminLayout.tsx
 * Layout wrapper for all /admin/* routes.
 * Applies admin theme CSS vars, data-grid background overlay,
 * and a 3-column structure: Sidebar | Main (8 col) | SystemInsight (4 col).
 */
import { Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import { AdminSidebar } from './AdminSidebar';
import { AdminInsightPanel } from './AdminInsightPanel';
import { adminTheme } from '../../themes/adminTheme';

export function AdminLayout() {
    // Inject theme CSS vars on mount
    useEffect(() => {
        const root = document.documentElement;
        Object.entries(adminTheme.cssVars).forEach(([k, v]) => root.style.setProperty(k, v));
        root.setAttribute('data-theme', 'admin');
        return () => root.removeAttribute('data-theme');
    }, []);

    return (
        <div
            className="relative min-h-screen overflow-hidden"
            style={{ background: adminTheme.colors.bgBase }}
        >
            {/* ── Admin background overlay: data-grid + architecture lines ── */}
            <div
                aria-hidden
                className="pointer-events-none fixed inset-0 z-0"
                style={{
                    backgroundImage: `
                        linear-gradient(rgba(37,99,235,0.04) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(37,99,235,0.04) 1px, transparent 1px)
                    `,
                    backgroundSize: '56px 56px',
                }}
            />
            {/* Faint diagonal architecture lines */}
            <div
                aria-hidden
                className="pointer-events-none fixed inset-0 z-0"
                style={{
                    backgroundImage: `
                        repeating-linear-gradient(
                            -45deg,
                            transparent,
                            transparent 120px,
                            rgba(37,99,235,0.025) 120px,
                            rgba(37,99,235,0.025) 121px
                        )
                    `,
                }}
            />
            {/* Top-left corner accent lines */}
            <div aria-hidden className="pointer-events-none fixed left-0 top-0 z-0">
                <div style={{
                    position: 'absolute', left: 0, top: 0,
                    width: '200px', height: '1px',
                    background: 'linear-gradient(90deg, rgba(37,99,235,0.5), transparent)',
                }} />
                <div style={{
                    position: 'absolute', left: 0, top: 0,
                    width: '1px', height: '200px',
                    background: 'linear-gradient(180deg, rgba(37,99,235,0.5), transparent)',
                }} />
            </div>
            {/* Bottom-right accent */}
            <div aria-hidden className="pointer-events-none fixed bottom-0 right-0 z-0">
                <div style={{
                    position: 'absolute', bottom: 0, right: 0,
                    width: '160px', height: '1px',
                    background: 'linear-gradient(270deg, rgba(37,99,235,0.3), transparent)',
                }} />
                <div style={{
                    position: 'absolute', bottom: 0, right: 0,
                    width: '1px', height: '160px',
                    background: 'linear-gradient(0deg, rgba(37,99,235,0.3), transparent)',
                }} />
            </div>

            {/* ── Layout body ── */}
            <div className="relative z-10 flex min-h-screen">
                <AdminSidebar />

                {/* Main content — offset by sidebar, split 8+4 on xl */}
                <div
                    className="flex flex-1 min-h-screen"
                    style={{ marginLeft: 'var(--t-sidebar-width)' }}
                >
                    {/* 8-col main area */}
                    <main className="flex-1 min-w-0 overflow-y-auto">
                        <Outlet />
                    </main>

                    {/* 4-col system insight panel */}
                    <aside
                        className="hidden xl:flex xl:flex-col shrink-0"
                        style={{
                            width: '300px',
                            background: 'var(--t-bg-surface)',
                            borderLeft: '1px solid var(--t-border)',
                            position: 'sticky',
                            top: 0,
                            height: '100vh',
                            overflowY: 'auto',
                        }}
                    >
                        <AdminInsightPanel />
                    </aside>
                </div>
            </div>
        </div>
    );
}
