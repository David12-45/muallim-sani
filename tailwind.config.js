/** @type {import('tailwindcss').Config} */

// Modern Duolingo-inspired Clean Minimalist Design System (Му'аллим Сани)
// Crisp Slate neutrals, vibrant Emerald primary, warm Amber gamification accents.
const slate = {
  50:  '#F8FAFC',
  100: '#F1F5F9',
  200: '#E2E8F0',
  300: '#CBD5E1',
  400: '#94A3B8',
  500: '#64748B',
  600: '#475569',
  650: '#3B485C',
  700: '#334155',
  750: '#263244',
  800: '#1E293B',
  850: '#162030',
  900: '#0F172A',
  950: '#090D16',
};

const emerald = {
  50:  '#ECFDF5',
  100: '#D1FAE5',
  200: '#A7F3D0',
  300: '#6EE7B7',
  400: '#34D399',
  500: '#10B981',
  600: '#059669',
  700: '#047857',
  750: '#06674B',
  800: '#065F46',
  850: '#064E3B',
  900: '#064E3B',
  950: '#022C22',
};

const amber = {
  50:  '#FFFBEB',
  100: '#FEF3C7',
  200: '#FDE68A',
  300: '#FCD34D',
  400: '#FBBF24',
  500: '#F59E0B',
  600: '#D97706',
  700: '#B45309',
  800: '#92400E',
  900: '#78350F',
  950: '#451A03',
};

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        arabic: ['"Scheherazade New"', '"Noto Naskh Arabic"', '"Amiri"', 'Traditional Arabic', 'Tahoma', 'serif'],
        quran: ['"Scheherazade New"', '"Amiri Quran"', '"Amiri"', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'fluid-sm': 'clamp(0.82rem, 0.78rem + 0.2vw, 0.92rem)',
        'fluid-lg': 'clamp(1.05rem, 0.95rem + 0.5vw, 1.25rem)',
        'fluid-xl': 'clamp(1.3rem, 1.05rem + 1.2vw, 1.85rem)',
        'fluid-2xl': 'clamp(1.6rem, 1.2rem + 2vw, 2.5rem)',
      },
      colors: {
        slate,
        emerald,
        amber,
        gold: amber,
        ink: slate,
      },
      letterSpacing: {
        kicker: '0.12em',
      },
      boxShadow: {
        'apple-xs': '0 1px 2px rgba(15, 23, 42, 0.04)',
        'apple-sm': '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        'apple-md': '0 4px 10px -2px rgba(15, 23, 42, 0.07), 0 2px 4px -1px rgba(15, 23, 42, 0.04)',
        'apple-lg': '0 12px 28px -6px rgba(15, 23, 42, 0.10), 0 4px 10px -2px rgba(15, 23, 42, 0.05)',
        'apple-xl': '0 24px 48px -8px rgba(15, 23, 42, 0.14), 0 8px 16px -4px rgba(15, 23, 42, 0.06)',
        'glow-emerald': '0 0 0 1px rgba(16, 185, 129, 0.30), 0 8px 24px -4px rgba(16, 185, 129, 0.22)',
        'glow-gold': '0 0 0 1px rgba(245, 158, 11, 0.35), 0 6px 18px -4px rgba(245, 158, 11, 0.28)',
        'lift': '0 1px 3px rgba(15, 23, 42, 0.05), 0 14px 30px -8px rgba(15, 23, 42, 0.12)',
      },
      transitionTimingFunction: {
        'out-soft': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
