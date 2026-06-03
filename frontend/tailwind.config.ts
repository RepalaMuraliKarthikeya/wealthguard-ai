import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        border: "var(--border)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        primary: {
          DEFAULT: "#00f2fe", // Cyber cyan
          dark: "#4facfe",    // Deep blue
        },
        secondary: {
          DEFAULT: "#10b981", // Emerald
          dark: "#059669",
        },
        accent: {
          DEFAULT: "#8b5cf6", // Violet
          danger: "#ef4444",  // Red alert
        },
        muted: {
          DEFAULT: "#1e293b", // Slate 800
          foreground: "#94a3b8", // Slate 400
        }
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        "glass-gradient": "linear-gradient(135deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.8) 100%)",
      },
      boxShadow: {
        "glow-cyan": "0 0 15px rgba(0, 242, 254, 0.3)",
        "glow-emerald": "0 0 15px rgba(16, 185, 129, 0.3)",
        "glow-red": "0 0 15px rgba(239, 68, 68, 0.3)",
      },
      animation: {
        "pulse-fast": "pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "glow-pulse": "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        glow: {
          "0%": { boxShadow: "0 0 5px rgba(0, 242, 254, 0.2)" },
          "100%": { boxShadow: "0 0 20px rgba(0, 242, 254, 0.5)" }
        }
      }
    },
  },
  plugins: [],
};

export default config;
