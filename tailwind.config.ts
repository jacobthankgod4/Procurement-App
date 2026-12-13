import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './features/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#131480', 700: '#131480', 500: '#4E5663', 400: '#686E7D', 300: '#9F9C9C' },
        brand: { DEFAULT: '#4EA62F', 50: '#EAF5E3', 100: '#D4EBC8', 600: '#3F8F26', 700: '#2F7319' },
        secondary: { DEFAULT: '#131480', 50: '#DFDFFA', 100: '#B9B9F5', 600: '#0E0F5E', 700: '#090A3D' },
        primary: { DEFAULT: '#B9B9F5', 50: '#DFDFFA', 100: '#B9B9F5' },
        canvas: '#F8F8F8',
        line: '#D9D9D9',
        ok: { DEFAULT: '#4EA62F', 50: '#EAF5E3' },
        warn: { DEFAULT: '#B54708', 50: '#FFFAEB' },
        bad: { DEFAULT: '#B42318', 50: '#FEF3F2' },
        info: { DEFAULT: '#131480', 50: '#DFDFFA' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(19,20,128,0.06), 0 1px 3px rgba(19,20,128,0.08)',
        pop: '0 8px 24px rgba(19,20,128,0.12)',
        btn: '0 4px 12px rgba(19,20,128,0.18)',
      },
      borderRadius: { card: '12px', xl: '0.75rem', '2xl': '1rem' },
      fontFamily: {
        sans: ['Satoshi', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config