/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { orange: '#F97316', navy: '#0F172A', slate: '#64748B', surface: '#F8FAFC' },
      },
      boxShadow: { card: '0 4px 20px rgba(15, 23, 42, 0.06)' },
    },
  },
  plugins: [],
}
