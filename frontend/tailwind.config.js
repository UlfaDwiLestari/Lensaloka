/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      },
      colors: {
        canvas: '#F8F7F4',
        surface: '#FFFFFF',
        ink: '#141413',
        stoneMuted: '#57534E',
        hairline: '#E5E2DC',
        copper: {
          DEFAULT: '#C26D1F',
          hover: '#9A5416',
          soft: '#FDF4EB'
        }
      }
    }
  },
  plugins: []
};
