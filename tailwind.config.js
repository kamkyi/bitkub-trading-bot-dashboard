/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Trading-desk palette: near-black surfaces so price colour carries
        // all the signal, with a single accent reserved for interaction.
        base: {
          950: '#07090d',
          900: '#0b0e14',
          850: '#10141c',
          800: '#161b25',
          750: '#1d232f',
          700: '#252c3a',
          600: '#333c4d',
          500: '#4a5568',
        },
        ink: {
          DEFAULT: '#e6e9ef',
          muted: '#9aa4b8',
          faint: '#6b7688',
        },
        accent: {
          DEFAULT: '#4c8dff',
          soft: '#1e3a6b',
        },
        // Semantic P&L colours. Never used decoratively.
        up: { DEFAULT: '#22c55e', soft: '#0e2e1c' },
        down: { DEFAULT: '#ef4444', soft: '#331416' },
        warn: { DEFAULT: '#f59e0b', soft: '#33260a' },
        // PAPER vs LIVE must be unmistakable at a glance.
        paper: { DEFAULT: '#38bdf8', soft: '#0b2b3d' },
        live: { DEFAULT: '#f43f5e', soft: '#3d0f1a' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      boxShadow: {
        panel: '0 1px 2px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.04)',
        raised: '0 8px 24px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.06)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
}
