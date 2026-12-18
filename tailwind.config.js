/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: 'var(--primary-50)',
          100: 'var(--primary-100)',
          200: 'var(--primary-200)',
          400: 'var(--primary-400)',
          500: 'var(--primary-500)',
          600: 'var(--primary-600)',
          700: 'var(--primary-700)',
          900: 'var(--primary-900)',
          DEFAULT: 'var(--primary-500)',
        },
        success: {
          500: 'var(--success-500)',
          DEFAULT: 'var(--success-500)',
        },
        warning: {
          500: 'var(--warning-500)',
          DEFAULT: 'var(--warning-500)',
        },
        danger: {
          500: 'var(--danger-500)',
          DEFAULT: 'var(--danger-500)',
        },
        info: {
          500: 'var(--info-500)',
          DEFAULT: 'var(--info-500)',
        },
        surface: 'var(--surface)',
        'surface-dark': '#0f172a',
        background: 'var(--background)',
        'background-dark': '#020617',
        border: 'var(--border)',
        'border-dark': '#1e293b',
        'text-primary': 'var(--text-primary)',
        'text-primary-dark': '#f1f5f9',
        'text-secondary': 'var(--text-secondary)',
        'text-secondary-dark': '#94a3b8',
      },
      borderRadius: {
        '2xl': '16px',
        'xl': '12px',
        'lg': '8px',
      },
      boxShadow: {
        'soft': '0 4px 20px rgba(15, 23, 42, 0.06)',
        'soft-hover': '0 8px 30px rgba(15, 23, 42, 0.10)',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [
    require('tailwindcss-animate'),
  ],
}
