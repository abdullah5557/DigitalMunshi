/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0effe',
          100: '#e4e0fd',
          200: '#ccc5fb',
          300: '#aa9cf8',
          400: '#8470f3',
          500: '#6c63ff',
          600: '#5a47f5',
          700: '#4a35e1',
          800: '#3d2cbc',
          900: '#342897',
          950: '#1f1660',
        },
        gold: {
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
        surface: {
          900: '#0a0a0f',
          800: '#12121a',
          700: '#1a1a2e',
          600: '#22223b',
          500: '#2d2d44',
        },
      },
      fontFamily: {
        sans:  ['Inter', 'system-ui', 'sans-serif'],
        urdu:  ['Noto Nastaliq Urdu', 'serif'],
      },
      animation: {
        'pulse-ring': 'pulse-ring 1.4s ease-out infinite',
        'float':      'float 3s ease-in-out infinite',
        'gradient':   'gradient 6s ease infinite',
        'shimmer':    'shimmer 2s linear infinite',
      },
      keyframes: {
        'pulse-ring': {
          '0%':   { boxShadow: '0 0 0 0 rgba(108,99,255,0.7)' },
          '70%':  { boxShadow: '0 0 0 16px rgba(108,99,255,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(108,99,255,0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-8px)' },
        },
        gradient: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%':      { backgroundPosition: '100% 50%' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      backgroundSize: {
        '300%': '300%',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
