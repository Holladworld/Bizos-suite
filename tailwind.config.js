/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#5D2A86',
          dark: '#4A1F6B',
          light: '#7B3FA6',
          soft: '#F3EDF8',
        },
        sidebar: '#F5F5F5',
        surface: '#FFFFFF',
        edge: '#E5E7EB',
        muted: '#262e38',
        charcoal: '#1E293B',
        ink: '#0F172A',
        devbar: '#1F2937',
        devbarLight: '#1d222b',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Syne"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        none: '0px',
      },
      boxShadow: {
        none: 'none',
        luxe: '0 1px 2px 0 rgba(15, 23, 42, 0.04)',
      },
      spacing: {
        18: '4.5rem',
      },
    },
  },
  plugins: [],
}
