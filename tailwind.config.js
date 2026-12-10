/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        lasalle: {
          navy: '#1B4A6B',
          navy2: '#143A55',
          blue: '#0A8FD8',
          sky: '#E3F2FD',
          line: '#DDE6EE',
        },
        fondo: '#F5F8FB',
        tinta: '#1E3A52',
        rosa: { bg: '#F8B4B4', text: '#B03A2E' },
        verde: { bg: '#C8F7A6', text: '#2E7D32' },
        amarillo: { bg: '#FDE9A8', text: '#8A5A00' },
        celeste: { bg: '#BDE7FA', text: '#1B4A6B' },
      },
      fontFamily: {
        sans: ['Ubuntu', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(27,74,107,.06), 0 8px 24px -12px rgba(27,74,107,.18)',
      },
    },
  },
  plugins: [],
};
