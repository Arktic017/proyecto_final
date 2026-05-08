import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Paleta SIMEC: azul corporativo + acentos
        brand: {
          50:  "#f0f6ff",
          100: "#dbe9ff",
          200: "#bdd5ff",
          300: "#90b6ff",
          400: "#5d8eff",
          500: "#3a68f5",
          600: "#2849e0",
          700: "#2138bb",
          800: "#1f3294",
          900: "#1f2f74",
          950: "#161e47",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
