import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Paleta SIMEC extraída del logo: rojo primario + azul secundario
        brand: {
          50:  "#FEF1F1",
          100: "#FCDEDF",
          200: "#FABDBF",
          300: "#F68E91",
          400: "#F25A5F",
          500: "#EE2B31",
          600: "#DE1219",
          700: "#B30F14",
          800: "#8E0B10",
          900: "#71090D",
          950: "#420507",
        },
        navy: {
          50:  "#F3F3FC",
          100: "#DFE0F6",
          200: "#C0C1ED",
          300: "#9093DF",
          400: "#6065D2",
          500: "#373CBE",
          600: "#2B2F97",
          700: "#222577",
          800: "#191B57",
          900: "#12143F",
          950: "#0B0C28",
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