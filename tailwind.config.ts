import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      colors: {
        dark: {
          bg: "#0B132B",
          surface: "#1C2541",
          text: "#F8FAFC",
          muted: "#94A3B8",
          accent: "#38BDF8",
          border: "#2D3A5C",
        },
      },
    },
  },
  plugins: [],
};
export default config;
