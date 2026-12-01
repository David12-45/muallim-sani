/** @type {import('tailwindcss').Config} */

// Дизайн-система «Казанский учебник / Тихая мастерская»
// Сформирована по Impeccable, Anthropic Frontend Design, Taste Skill и Emil Kowalski
const ink = {
  50:  '#F9F8F4',
  100: '#F1EFE8',
  200: '#E2DFD5',
  300: '#CBC7BA',
  400: '#9B988C',
  500: '#6F726B',
  600: '#4B554F',
  700: '#333B36',
  800: '#1F2622',
  900: '#141916',
  950: '#0C110F',
};

const emerald = {
  50:  '#EEF6F2',
  100: '#D6EAE1',
  200: '#AED5C4',
  300: '#76B89E',
  400: '#3D9A78',
  500: '#197D5E',
  600: '#0E634D',
  700: '#0B503E',
  800: '#0A4032',
  850: '#083429',
  900: '#072A21',
  950: '#041C16',
};

const brass = {
  50:  '#FBF6EB',
  100: '#F4E8CD',
  200: '#E8CF99',
  300: '#D9B262',
  400: '#C89635',
  500: '#B87D1E',
  600: '#986316',
  700: '#784C13',
  800: '#5E3B11',
  900: '#492E0F',
  950: '#2E1C08',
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
        arabic: ['"Scheherazade New"', '"Noto Naskh Arabic"', '"Amiri"', 'Traditional Arabic', 'serif'],
        quran: ['"Scheherazade New"', '"Amiri Quran"', '"Amiri"', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        slate: ink,
        stone: ink,
        emerald,
        amber: brass,
        gold: brass,
        ink,
      },
      transitionTimingFunction: {
        'emil-out': 'cubic-bezier(0.23, 1, 0.32, 1)',
        'emil-in-out': 'cubic-bezier(0.77, 0, 0.175, 1)',
        'emil-drawer': 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
    },
  },
  plugins: [],
};
