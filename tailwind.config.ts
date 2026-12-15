import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#178a6c",
        secondary: "#0f6b52",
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