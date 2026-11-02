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
        vyaya: {
          bg: '#000000',
          card: '#131315',
          cardElevated: '#1A1A1E',
          item: '#1C1C1F',
          pill: '#222226',
          border: '#27272A',
          borderSubtle: '#1E1E22',
          textMuted: '#8E8E93',
          textDark: '#52525B',
          accent: '#FFFFFF'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        heading: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '18px',
        '3xl': '24px',
        '4xl': '32px',
      },
      boxShadow: {
        'floating': '0 10px 30px rgba(0, 0, 0, 0.8)',
        'white-button': '0 4px 14px rgba(255, 255, 255, 0.15)',
      }
    },
  },
  plugins: [],
}
