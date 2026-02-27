/**
 * adminTheme.ts
 * Deep Enterprise Blue — Infrastructure & Control
 * Professional matte finish. No gradients, no glow.
 */
export const adminTheme = {
    id: 'admin' as const,
    label: 'Operations Control',

    colors: {
        bgBase: '#0F172A',
        bgSurface: '#1E293B',
        bgRaised: '#263348',
        bgOverlay: '#1A2844',

        accent: '#2563EB',
        accentDim: 'rgba(37,99,235,0.15)',
        accentHover: '#1D4ED8',

        border: '#334155',
        borderFaint: '#27374d',

        textPrimary: '#E2E8F0',
        textSecondary: '#94A3B8',
        textMuted: '#475569',
    },

    severity: {
        Critical: '#EF4444',
        High: '#EF4444',
        Medium: '#F59E0B',
        Low: '#3B82F6',
    },

    statusColors: {
        Open: '#60A5FA',
        Investigating: '#F59E0B',
        Closed: '#475569',
    },

    // CSS variables injected onto the root for this theme
    cssVars: {
        '--t-bg-base': '#0F172A',
        '--t-bg-surface': '#1E293B',
        '--t-bg-raised': '#263348',
        '--t-accent': '#2563EB',
        '--t-accent-dim': 'rgba(37,99,235,0.15)',
        '--t-border': '#334155',
        '--t-border-faint': '#27374d',
        '--t-text-primary': '#E2E8F0',
        '--t-text-secondary': '#94A3B8',
        '--t-text-muted': '#475569',
        '--t-sidebar-width': '220px',
    },

    // Background overlay config
    bgPattern: 'admin-grid',
} as const;

export type AdminTheme = typeof adminTheme;
