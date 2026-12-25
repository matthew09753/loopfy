/** @type {import('tailwindcss').Config} */
export default {
  content: ['./client/index.html', './client/src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#000000',
          900: '#0b0b0b',
          850: '#121212',
          800: '#181818',
          750: '#1f1f1f',
          700: '#242424',
          650: '#282828',
          600: '#333333',
          500: '#4a4a4a',
        },
        accent: {
          DEFAULT: '#1DB954',
          bright: '#1ed760',
          dark: '#169c46',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
