/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        parchment: '#FAF8F5',
        obsidian: '#0F1115',
        'obsidian-surface': '#161920',
        'obsidian-border': '#262A34',
        bronze: {
          DEFAULT: '#8C7355',
          light: '#B89B78',
          dark: '#705A40',
          muted: '#E8DFD3',
        },
        ink: {
          DEFAULT: '#1C1917',
          muted: '#57534E',
        },
        stonehair: '#E7E2D8',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'Cambria', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
