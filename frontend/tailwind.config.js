/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
                mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
            },
            colors: {
                soc: {
                    base: '#07070d',
                    surface: '#0b0b13',
                    raised: '#101019',
                    overlay: '#13131e',
                },
                violet: {
                    950: '#2e1065',
                },
            },
            borderColor: {
                DEFAULT: 'rgba(255,255,255,0.06)',
            },
            fontSize: {
                '2xs': ['10px', { lineHeight: '1.4', letterSpacing: '0.08em' }],
            },
            animation: {
                'fade-in': 'fadeIn   0.2s ease-out',
                'slide-up': 'slideUp  0.25s ease-out',
                'count-in': 'countIn  0.25s ease-out',
            },
            keyframes: {
                fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
                slideUp: { '0%': { opacity: '0', transform: 'translateY(6px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
                countIn: { '0%': { opacity: '0', transform: 'translateY(5px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
            },
        },
    },
    plugins: [],
};
