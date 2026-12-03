/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Swiss Archival Precision Tokens
        canvas: '#F4F1EA',
        surface: '#EAE5DC',
        rule: '#D6D0C4',
        accent: {
          DEFAULT: '#8C6239',
          hover: '#734F2C',
          dark: '#B8936A',
        },
        // Backward-compatible aliases
        parchment: '#F4F1EA',
        obsidian: '#0F1115',
        'obsidian-surface': '#161920',
        'obsidian-border': '#262A34',
        bronze: {
          DEFAULT: '#8C6239',
          light: '#B8936A',
          dark: '#734F2C',
          muted: '#EAE5DC',
        },
        ink: {
          DEFAULT: '#191816',
          muted: '#57534E',
        },
        stonehair: '#D6D0C4',
      },
      fontFamily: {
        serif: ['var(--font-serif)', '"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['var(--font-mono)', '"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
