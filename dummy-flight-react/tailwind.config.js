/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./public/index.html", "./src/**/*.{js,jsx}"],
  theme: {
    borderRadius: {
      none: "0px",
      sm: "2px",
      DEFAULT: "4px",
      md: "6px",
      lg: "6px",
      xl: "8px",
      "2xl": "8px",
      "3xl": "8px",
      full: "9999px",
    },
    extend: {
      colors: {
        // Brand palette  deep indigo/sky for a trustworthy travel feel.
        brand: {
          50: "#eef4ff",
          100: "#d9e6ff",
          200: "#bcd2ff",
          300: "#8eb5ff",
          400: "#598cff",
          500: "#3b63ff",
          600: "#2342f5",
          700: "#1c31e1",
          800: "#1d2bb6",
          900: "#1d2b8f",
          950: "#161a57",
        },
        ink: {
          DEFAULT: "#0f172a",
          soft: "#334155",
          muted: "#64748b",
        },
      },
      fontFamily: {
        sans: ["DM Sans", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 10px 40px -12px rgba(15, 23, 42, 0.18)",
      },
      container: {
        center: true,
        padding: { DEFAULT: "1rem", lg: "2rem" },
      },
    },
  },
  plugins: [],
};
