/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        surface: {
          main: 'var(--bg-main)',
          nav: 'var(--bg-nav)',
          card: 'var(--bg-card)',
          secondary: 'var(--bg-card-secondary)',
          input: 'var(--bg-input)',
        },
        accent: {
          teal: 'var(--accent-primary)',
          tealHover: 'var(--accent-primary-hover)',
          sage: 'var(--color-success)',
          amber: 'var(--color-warning)',
          danger: 'var(--color-danger)',
        },
        ink: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
        },
        line: {
          DEFAULT: 'var(--border-color)',
        },
      },
    },
  },
  plugins: [],
}
