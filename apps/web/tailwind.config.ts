import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cacao: {
          950: '#1C100B',
          900: '#2A1810',
          800: '#3F291C',
          700: '#5C4030',
          600: '#7A5644',
        },
        cream: {
          50: '#FBF7F1',
          100: '#F4EBDF',
          200: '#E6D5C3',
        },
        gold: {
          400: '#C6A15A',
          600: '#8C6A2F',
          700: '#6E5224',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans: ['var(--font-ui)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 18px 50px rgba(42, 24, 16, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
