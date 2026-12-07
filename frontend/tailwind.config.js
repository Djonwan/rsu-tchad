/** @type {import('tailwindcss').Config} */
import typography from "@tailwindcss/typography";

export default {
  content: ["./index.html", "./src/**/*.{ts,html}"],
  theme: {
    extend: {
      colors: {
        nuit: {
          DEFAULT: "#0a3d62", // couleur principale
          900: "#062843",     // plus foncé : pied de page, bandeaux sombres
          800: "#0a3d62",     // = couleur principale
          700: "#12507F",     // plus clair : survols, dégradés
          50: "#EAF2F8",     // fond très clair teinté
        },
        ardoise: "#222f3e",   // gris-bleu, utilisable avec bg-ardoise
        royal: { DEFAULT: "#1459A8", 600: "#1459A8", 700: "#0F4A8E", 500: "#2A6FBF", 100: "#DCE9F8", 50: "#F0F6FD" },
        soleil: { DEFAULT: "#F5C400", 600: "#D9AD00", 100: "#FFF6CC" },
        brique: { DEFAULT: "#C8102E" },
        clair: "#F4F6F9",
        encre: "#14213D",
      },
      fontFamily: {
        sans: ['"Inter Variable"', "system-ui", "sans-serif"],
        serif: ['"Source Serif 4 Variable"', "Georgia", "serif"],
      },
      maxWidth: { site: "80rem" },
      boxShadow: { card: "0 1px 2px rgba(10,61,98,.06), 0 8px 24px -12px rgba(10,61,98,.18)" },
    },
  },
  plugins: [typography],
};
