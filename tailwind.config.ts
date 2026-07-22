import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: "#1976D2",
          red: "#E62828",
          dark: "#111111",
          gray: {
            50: "#F8F8F8",
            100: "#E8E8E8",
            200: "#D0D0D0",
            300: "#A0A0A0",
            400: "#808080",
            500: "#606060",
            600: "#404040",
            700: "#2A2A2A",
            800: "#1A1A1A",
            900: "#0D0D0D",
          },
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"] as const,
        display: ["Inter", "system-ui", "sans-serif"] as const,
      },
      animation: {
        "shimmer": "shimmer 2s infinite linear",
        "fade-in": "fadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "slide-up": "slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        "scale-in": "scaleIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards",
      },
      keyframes: {
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(40px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        scaleIn: {
          "0%": { opacity: "0", transform: "scale(0.9)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
