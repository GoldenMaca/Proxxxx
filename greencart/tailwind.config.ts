import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: "#183c2d",
        sage: "#e5eee4",
        cream: "#f7f6f0",
        lime: "#c5e85d",
      },
    },
  },
  plugins: [],
};

export default config;
