/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0E1B2A',
          deep: '#0A1420',
          surface: '#142438',
          raised: '#1B2E47',
        },
        ink: {
          DEFAULT: '#E8F0F7',
          muted: '#93A8BE',
          faint: '#647C93',
        },
        accent: {
          DEFAULT: '#4FD1C5',
          dim: '#2C7A72',
        },
      },
      fontFamily: {
        display: ['Sora', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        card: '0 8px 30px rgba(2, 12, 24, 0.35)',
        glow: '0 0 24px rgba(79, 209, 197, 0.25)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s ease-out both',
        'fade-in': 'fade-in 0.35s ease-out both',
      },
    },
  },
  plugins: [],
};
