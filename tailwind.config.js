/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        maroon: {
          950: '#2d060e',
          900: '#470a16',
          800: '#64101f',
          700: '#82172a',
          600: '#a32138',
        },
        saffron: {
          50: '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
        },
        parchment: {
          50: '#fffdf7',
          100: '#fff8e8',
          200: '#f9ebd0',
          300: '#efd7ac',
        },
        emerald: {
          600: '#059669',
          700: '#047857',
          800: '#065f46',
        },
      },
      fontFamily: {
        display: ['"Cinzel"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Telugu"', 'system-ui', 'sans-serif'],
        telugu: ['"Noto Sans Telugu"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      boxShadow: {
        ball: 'inset -6px -8px 16px rgba(0,0,0,0.28), inset 5px 5px 12px rgba(255,255,255,0.45), 0 8px 20px rgba(0,0,0,0.35)',
        ticket: '0 10px 28px rgba(45,6,14,0.28), 0 2px 6px rgba(45,6,14,0.18)',
        gold: '0 4px 18px rgba(245,158,11,0.35)',
      },
      keyframes: {
        popIn: {
          '0%': { transform: 'scale(0.35) rotate(-25deg)', opacity: '0' },
          '65%': { transform: 'scale(1.1) rotate(4deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(0deg)', opacity: '1' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(251, 191, 36, 0.55)' },
          '50%': { boxShadow: '0 0 0 14px rgba(251, 191, 36, 0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        'pop-in': 'popIn 0.48s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        'pulse-glow': 'pulseGlow 2.2s ease-in-out infinite',
        shimmer: 'shimmer 2.5s linear infinite',
        'float-slow': 'floatSlow 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
