/**
 * analystTheme.ts
 * Amber Tactical — Operational & Live Threat Response
 * Active. Alive. Purposeful.
 */
export const analystTheme = {
    id: 'analyst' as const,
    label: 'Threat Operations',

    colors: {
        bgBase: '#111827',
        bgSurface: '#1F2937',
        bgRaised: '#273140',
        bgOverlay: '#1A2535',

        accent: '#F59E0B',
        accentDim: 'rgba(245,158,11,0.12)',
        accentHover: '#D97706',

        border: '#374151',
        borderFaint: '#2d3748',

        textPrimary: '#F3F4F6',
        textSecondary: '#9CA3AF',
        textMuted: '#4B5563',
    },

    severity: {
        Critical: '#F87171',
        High: '#F87171',
        Medium: '#FBBF24',
        Low: '#60A5FA',
    },

    statusColors: {
        Open: '#60A5FA',
        Investigating: '#FBBF24',
        Closed: '#4B5563',
    },

    cssVars: {
        '--t-bg-base': '#111827',
        '--t-bg-surface': '#1F2937',
        '--t-bg-raised': '#273140',
        '--t-accent': '#F59E0B',
        '--t-accent-dim': 'rgba(245,158,11,0.12)',
        '--t-border': '#374151',
        '--t-border-faint': '#2d3748',
        '--t-text-primary': '#F3F4F6',
        '--t-text-secondary': '#9CA3AF',
        '--t-text-muted': '#4B5563',
        '--t-sidebar-width': '200px',
    },

    bgPattern: 'analyst-tactical',
} as const;

export type AnalystTheme = typeof analystTheme;
