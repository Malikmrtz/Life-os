/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Exact design tokens from the brief.
        bg: '#111816',
        card: '#1B2520',
        elevated: '#243129',
        gold: '#D6B77A',
        ink: '#F2F4EE',
        muted: '#9AA79E',
        line: '#2C3A32',
        'line-strong': '#3B4D42',
        // Primary accent is a CSS variable so the accent preference can change it at runtime.
        accent: 'rgb(var(--accent) / <alpha-value>)',
        danger: '#E8907E',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
        tile: '14px',
        sheet: '22px',
      },
      boxShadow: {
        sheet: '0 -8px 40px rgba(0,0,0,0.45)',
        pop: '0 8px 30px rgba(0,0,0,0.35)',
      },
      keyframes: {
        shimmer: { '0%': { opacity: '0.55' }, '50%': { opacity: '1' }, '100%': { opacity: '0.55' } },
      },
      animation: { shimmer: 'shimmer 1.6s ease-in-out infinite' },
    },
  },
  plugins: [],
}
