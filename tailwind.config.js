/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'var(--paper)',
        card: 'var(--card)',
        sand: 'var(--sand)',
        line: 'var(--line)',
        ink: { DEFAULT: 'var(--ink)', soft: 'var(--ink-soft)', faint: 'var(--ink-faint)' },
        clay: { DEFAULT: 'var(--clay)', deep: 'var(--clay-deep)' },
        blush: 'var(--blush)',
        st: {
          available: 'var(--st-available)',
          'available-bg': 'var(--st-available-bg)',
          requested: 'var(--st-requested)',
          'requested-bg': 'var(--st-requested-bg)',
          lent: 'var(--st-lent)',
          'lent-bg': 'var(--st-lent-bg)',
          overdue: 'var(--st-overdue)',
          'overdue-bg': 'var(--st-overdue-bg)',
          returned: 'var(--st-returned)',
          'returned-bg': 'var(--st-returned-bg)',
          declined: 'var(--st-declined)',
          'declined-bg': 'var(--st-declined-bg)',
        },
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['Figtree', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        xs: ['13px', { lineHeight: '1.5' }],
        sm: ['14px', { lineHeight: '1.5' }],
        base: ['16px', { lineHeight: '1.5' }],
        lg: ['20px', { lineHeight: '1.4' }],
        xl: ['28px', { lineHeight: '1.25' }],
        '2xl': ['40px', { lineHeight: '1.15' }],
      },
      borderRadius: {
        DEFAULT: '8px',
        card: '12px',
      },
      boxShadow: {
        sheet: '0 8px 24px -12px rgba(46,39,35,.18)',
      },
      maxWidth: {
        content: '1200px',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'sheet-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 180ms ease-out',
        'sheet-up': 'sheet-up 220ms ease-out',
        'toast-in': 'toast-in 200ms ease-out',
      },
    },
  },
  plugins: [],
};
