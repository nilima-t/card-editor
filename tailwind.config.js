/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
        },
        background: {
          light: 'rgb(249, 250, 251)',
          dark: 'rgb(17, 24, 39)',
        },
        surface: {
          light: 'rgb(255, 255, 255)',
          dark: 'rgb(31, 41, 55)',
        },
        foreground: {
          light: 'rgb(17, 24, 39)',
          dark: 'rgb(249, 250, 251)',
        }
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
}