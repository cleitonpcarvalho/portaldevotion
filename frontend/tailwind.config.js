/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: 'oklch(0.05 0 0)',
          gold: 'oklch(0.71 0.085 80)',
          light: 'oklch(0.945 0.012 78)',
        },
      },
      fontFamily: {
        heading: ['"Cormorant Garamond"', 'serif'],
        body: ['Inter', 'sans-serif'],
      },
      letterSpacing: {
        luxury: '2.2px',
        luxe: '2.88px',
      },
      transitionTimingFunction: {
        brand: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      transitionDuration: {
        500: '500ms',
        700: '700ms',
      },
      borderRadius: {
        sharp: '0px',
        pill: '9999px',
      },
    },
  },
  plugins: [],
}
