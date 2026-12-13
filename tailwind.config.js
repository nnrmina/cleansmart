/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        industrial: {
          bg: '#0b0f14',
          panel: '#121821',
          surface: '#18212d',
          border: '#243244',
          accent: '#06b6d4',
          blue: '#3b82f6',
          ok: '#10b981',
          warn: '#f59e0b',
          err: '#ef4444',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
