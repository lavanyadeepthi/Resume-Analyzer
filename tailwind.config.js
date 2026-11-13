/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        navy: {
          50: '#F2F5F9',
          100: '#E2E9F2',
          200: '#C5D4E5',
          500: '#2B4C7E',
          600: '#1E3A5F',
          700: '#162D4A',
          800: '#102137',
        }
      }
    },
  },
  plugins: [],
}
