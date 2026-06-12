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
          DEFAULT: '#2563EB',
          dark: '#1D4ED8',
          light: '#60A5FA'
        },
        success: {
          DEFAULT: '#22C55E',
          dark: '#15803D',
          light: '#86EFAC'
        },
        warning: {
          DEFAULT: '#F59E0B',
          dark: '#D97706',
          light: '#FDE047'
        },
        danger: {
          DEFAULT: '#EF4444',
          dark: '#B91C1C',
          light: '#FCA5A5'
        },
        bgLight: '#F8FAFC',
        bgDark: '#0F172A',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
