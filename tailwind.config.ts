import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#3b82f6",
        secondary: "#10b981",
        warning: "#f59e0b",
        danger: "#ef4444",
        background: "#f8fafc",
        card: "#ffffff",
        border: "#e2e8f0",
      },
    },
  },
  plugins: [],
} satisfies Config;