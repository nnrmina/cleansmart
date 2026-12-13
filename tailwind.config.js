/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        hmi: {
          bg: '#171C22',
          chrome: '#222A32',
          panel: '#262F38',
          panelHover: '#2E3843',
          border: '#394550',
          borderStrong: '#4B5A68',
          text: '#E0E6EB',
          muted: '#9AA7B2',
          dim: '#6E7D8A',
          run: '#389E68',
          runBg: '#1C3026',
          warn: '#C98E2C',
          warnBg: '#332818',
          fault: '#C94444',
          faultBg: '#361E20',
          info: '#3E7FB8',
          infoBg: '#1D2D3D',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Consolas', 'ui-monospace', 'monospace'],
        sans: ['Inter', 'Segoe UI', 'Roboto', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
