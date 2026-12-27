import type { Config } from "tailwindcss";

/** Style « Piste », commun avec Klarte Coach : gris clair, cartes blanches, un seul accent. */
const config: Config = {
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}", "./src/features/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        fond: "#F2F3F5",
        encre: "#101114",
        gris: "#5B6068",
        filet: "#ECEEF1",
        vide: "#DADDE2",
        piste: { DEFAULT: "#D63A12", texte: "#C8330F" },
      },
      fontFamily: { sans: ["var(--font-archivo)", "-apple-system", "system-ui", "sans-serif"] },
      keyframes: {
        monte: { from: { opacity: "0", transform: "translateY(10px)" }, to: { opacity: "1", transform: "none" } },
        feuille: { from: { transform: "translateY(60px)", opacity: "0" }, to: { transform: "none", opacity: "1" } },
      },
      animation: { monte: "monte .22s ease-out", feuille: "feuille .22s ease-out" },
    },
  },
  plugins: [],
};

export default config;
