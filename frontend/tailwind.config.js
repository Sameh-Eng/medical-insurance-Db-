/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#0a1628",
        secondary: "#00c9a7",
        background: "#f8f9ff",
        surface: "#ffffff",
        "on-surface": "#0b1c30",
        "surface-container": "#e5eeff",
        teal: {
          500: "#00c9a7",
          600: "#00b596",
        },
        navy: {
          900: "#0a1628",
        }
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
}
