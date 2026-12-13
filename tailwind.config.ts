import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './features/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#101828', 700: '#1D2939', 500: '#475467', 400: '#667085', 300: '#98A2B3' },
        brand: { DEFAULT: '#1677FF', 50: '#EFF6FF', 100: '#DBEAFE', 600: '#0B5FD8', 700: '#0A4FB3' },
        teal: { DEFAULT: '#0F9D91', 50: '#ECFDF8' },
        canvas: '#F8FAFC',
        line: '#EAECF0',
        ok: { DEFAULT: '#067647', 50: '#ECFDF3' },
        warn: { DEFAULT: '#B54708', 50: '#FFFAEB' },
        bad: { DEFAULT: '#B42318', 50: '#FEF3F2' },
        info: { DEFAULT: '#175CD3', 50: '#EFF8FF' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,0.04), 0 1px 3px rgba(16,24,40,0.06)',
        pop: '0 8px 24px rgba(16,24,40,0.08)',
      },
      borderRadius: { card: '12px' },
      fontFamily: { sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'] },
    },
  },
  plugins: [],
}

export default config
