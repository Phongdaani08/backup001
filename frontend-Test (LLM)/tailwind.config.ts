import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0B1013",
        panel: "#12181C",
        line: "#1F2A2F",
        fog: "#8296A0",
        mist: "#C7D2D6",
        amber: "#E8AA5E",   // generating-sql state
        violet: "#9C8CF0",  // retrieving state
        teal: "#5FB8A6",    // executing state
        rose: "#E07A6B",    // error / failed state
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
    },
  },
  plugins: [],
};
export default config;
