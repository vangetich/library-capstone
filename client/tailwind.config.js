/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Swiss Archival Precision Tokens
        canvas: '#F5F2EB',
        surface: '#EAE5DC',
        rule: '#D4CEC2',
        olive: {
          DEFAULT: '#3F4D3A',
          light: '#6BAF8D',
        },
        oxblood: {
          DEFAULT: '#7A2E2A',
          dark: '#C96A63',
        },
        accent: {
          DEFAULT: '#8C6239',
          hover: '#734F2C',
          dark: '#B8936A',
        },
        // Backward-compatible aliases
        parchment: '#F5F2EB',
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
          DEFAULT: '#181715',
          muted: '#5E5A53',
        },
        stonehair: '#D4CEC2',
      },
      fontFamily: {
        serif: ['var(--font-serif)', '"Instrument Serif"', 'Georgia', 'serif'],
        cormorant: ['var(--font-cormorant)', '"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['var(--font-mono)', '"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
