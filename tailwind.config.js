/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#25201b',
          soft: '#594f45'
        },
        paper: {
          cream: '#f4ebd8',
          warm: '#eadbc0',
          edge: '#fbf6eb'
        },
        navy: {
          deep: '#152336',
          mid: '#243b57'
        },
        ochre: {
          DEFAULT: '#dfa83b',
          deep: '#b87e1d'
        },
        terracotta: {
          DEFAULT: '#b85c38',
          bright: '#c96841',
          cross: '#8f432b'
        },
        sage: {
          DEFAULT: '#587255'
        },
        brass: {
          light: '#e7c675',
          dark: '#8c6623'
        }
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Nunito"', 'system-ui', '-apple-system', 'sans-serif']
      },
      boxShadow: {
        cutout: '0 10px 24px rgba(8, 14, 24, 0.48), 0 3px 6px rgba(8, 14, 24, 0.34)',
        chip: '0 5px 14px rgba(8, 14, 24, 0.42)'
      }
    }
  },
  plugins: []
};
