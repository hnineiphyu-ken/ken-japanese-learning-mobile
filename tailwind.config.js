/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#c73e2c',
        primaryDark: '#b33524',
        ink: '#0f172a',
        inkSecondary: '#1e293b',
        muted: '#475569',
        faint: '#64748b',
        surface: '#f8fafc',
        subtle: '#f1f5f9',
        line: '#cbd5e1',
        lineSoft: '#e2e8f0',
        ok: '#059669',
        okBg: '#ecfdf5',
        bad: '#dc2626',
        badBg: '#fef2f2',
      },
    },
  },
  plugins: [],
};
