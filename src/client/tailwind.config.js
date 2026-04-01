/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#00FFA3",
        secondary: "#0075FF",
        dark: "#0A0B0D",
        card: "rgba(26, 30, 35, 0.6)",
      },
      backgroundImage: {
        'gradient-premium': 'linear-gradient(135deg, #00FFA3 0%, #0075FF 100%)',
      }
    },
  },
  plugins: [],
}
