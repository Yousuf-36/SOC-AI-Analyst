/**
 * AnalystLayout.tsx
 * Layout wrapper for all /analyst/* routes.
 * Applies amber tactical theme CSS vars, tactical world-map background overlay,
 * a top live alert ticker, and a 2-column structure: Sidebar | Full-width content.
 * The right Investigation Panel is rendered per page (not in the layout).
 */
import { Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import { AnalystSidebar } from './AnalystSidebar';
import { LiveAlertTicker } from './LiveAlertTicker';
import { analystTheme } from '../../themes/analystTheme';

export function AnalystLayout() {
    useEffect(() => {
        const root = document.documentElement;
        Object.entries(analystTheme.cssVars).forEach(([k, v]) => root.style.setProperty(k, v));
        root.setAttribute('data-theme', 'analyst');
        return () => root.removeAttribute('data-theme');
    }, []);

    return (
        <div
            className="relative min-h-screen overflow-hidden"
            style={{ background: analystTheme.colors.bgBase }}
        >
            {/* ── Analyst background: tactical grid + network lines + vignette ── */}

            {/* Faint tactical grid */}
            <div
                aria-hidden
                className="pointer-events-none fixed inset-0 z-0"
                style={{
                    backgroundImage: `
                        linear-gradient(rgba(245,158,11,0.03) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(245,158,11,0.03) 1px, transparent 1px)
                    `,
                    backgroundSize: '40px 40px',
                }}
            />

            {/* Abstract cyber network lines (diagonal, low opacity) */}
            <div
                aria-hidden
                className="pointer-events-none fixed inset-0 z-0"
                style={{
                    backgroundImage: `
                        repeating-linear-gradient(
                            30deg,
                            transparent,
                            transparent 80px,
                            rgba(245,158,11,0.02) 80px,
                            rgba(245,158,11,0.02) 81px
                        ),
                        repeating-linear-gradient(
                            -30deg,
                            transparent,
                            transparent 80px,
                            rgba(96,165,250,0.015) 80px,
                            rgba(96,165,250,0.015) 81px
                        )
                    `,
                }}
            />

            {/* Dot-matrix world map silhouette (simplified cluster dots) */}
            <div
                aria-hidden
                className="pointer-events-none fixed inset-0 z-0"
                style={{
                    backgroundImage: `radial-gradient(circle, rgba(245,158,11,0.07) 1px, transparent 1px)`,
                    backgroundSize: '22px 22px',
                    backgroundPosition: '0 0',
                    maskImage: 'radial-gradient(ellipse 90% 70% at 50% 50%, black 40%, transparent 100%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 90% 70% at 50% 50%, black 40%, transparent 100%)',
                    opacity: 0.45,
                }}
            />

            {/* Vignette edge darkening */}
            <div
                aria-hidden
                className="pointer-events-none fixed inset-0 z-0"
                style={{
                    background: `
                        radial-gradient(ellipse 100% 100% at 50% 50%,
                            transparent 60%,
                            rgba(0,0,0,0.5) 100%)
                    `,
                }}
            />

            {/* Amber corner accent */}
            <div aria-hidden className="pointer-events-none fixed right-0 top-0 z-0">
                <div style={{
                    position: 'absolute', right: 0, top: 0,
                    width: '180px', height: '1px',
                    background: 'linear-gradient(270deg, rgba(245,158,11,0.35), transparent)',
                }} />
                <div style={{
                    position: 'absolute', right: 0, top: 0,
                    width: '1px', height: '180px',
                    background: 'linear-gradient(180deg, rgba(245,158,11,0.35), transparent)',
                }} />
            </div>

            {/* ── Layout body ── */}
            <div className="relative z-10 flex min-h-screen">
                <AnalystSidebar />

                <div
                    className="flex min-h-screen flex-1 flex-col"
                    style={{ marginLeft: 'var(--t-sidebar-width)' }}
                >
                    {/* Live alert ticker */}
                    <LiveAlertTicker />

                    {/* Page content */}
                    <main className="flex-1 overflow-y-auto">
                        <Outlet />
                    </main>
                </div>
            </div>
        </div>
    );
}
