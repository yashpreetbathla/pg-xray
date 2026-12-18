import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    borderRadius: { none: "0", DEFAULT: "0", full: "0" },
    extend: {
      colors: {
        ground: "#000000",
        well: "#181816",
        panel: "#1f201c",
        rule: "#30312b",
        "rule-strong": "#46463e",
        bone: "#f0f1e9",
        dim: "#a0a196",
        faint: "#88897f",
        lemon: "#fbffc9",
      },
      fontFamily: {
        sans: ["Satoshi", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono Variable"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      letterSpacing: { head: "-0.045em" },
      transitionTimingFunction: { out: "cubic-bezier(.23,1,.32,1)" },
      fontSize: { "2xs": ["10px", "14px"] },
    },
  },
  plugins: [],
} satisfies Config;
