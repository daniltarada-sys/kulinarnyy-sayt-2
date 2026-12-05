/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Основной акцент проекта — тот же оранжевый, но с полной шкалой,
        // чтобы не смешивать brand и orange-500 в разных местах интерфейса.
        brand: {
          50: '#FFF4EE',
          100: '#FFE4D6',
          200: '#FFC7AC',
          300: '#FFA277',
          400: '#FF7C46',
          500: '#FF5A1F',
          600: '#F0430A',
          700: '#C73507',
          800: '#9D2C0A',
          900: '#7C260C',
        },
        // Нейтральная гамма: тёплый графит вместо чистого серого.
        ink: {
          50: '#F8F8F7',
          100: '#F0EFED',
          200: '#E3E1DD',
          300: '#C9C6C0',
          400: '#A5A19A',
          500: '#7D7973',
          600: '#5C5852',
          700: '#403D39',
          800: '#2B2926',
          900: '#1A1A1A',
        },
        cream: {
          50: '#FFFBF7',
          100: '#FFF6EE',
          200: '#FFEEDF',
        },
        dark: '#1A1A1A',
        surface: '#F9F9F9',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(26, 26, 26, 0.04), 0 10px 30px -18px rgba(26, 26, 26, 0.25)',
        card: '0 2px 6px rgba(26, 26, 26, 0.04), 0 18px 40px -24px rgba(26, 26, 26, 0.35)',
        lift: '0 8px 18px rgba(26, 26, 26, 0.06), 0 30px 60px -30px rgba(255, 90, 31, 0.45)',
        glow: '0 12px 30px -12px rgba(255, 90, 31, 0.55)',
      },
      backgroundImage: {
        'hero-glow':
          'radial-gradient(120% 120% at 15% 0%, #FFE4D6 0%, #FFF6EE 42%, #F9F9F9 100%)',
        'brand-fade': 'linear-gradient(135deg, #FF7C46 0%, #FF5A1F 55%, #F0430A 100%)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(24px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.35s ease-out both',
        'fade-up': 'fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
        'scale-in': 'scale-in 0.25s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-right': 'slide-in-right 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
        shimmer: 'shimmer 1.6s linear infinite',
        float: 'float 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
