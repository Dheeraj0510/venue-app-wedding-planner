/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#FAF6EF",
        emerald: {
          DEFAULT: "#123D32",
          light: "#1C5949",
          pale: "#E5EEE9"
        },
        gold: "#B78D4A",
        ink: "#1E2823",
        muted: "#737A74"
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        display: ["Fraunces", "serif"]
      },
      boxShadow: {
        card: "0 24px 70px rgba(27, 47, 37, 0.09)"
      }
    }
  },
  plugins: []
};
