import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    borderRadius: { none: "0", DEFAULT: "0", full: "0" },
    extend: {
      colors: {
        ground: "rgb(var(--ground) / <alpha-value>)",
        well: "rgb(var(--well) / <alpha-value>)",
        panel: "rgb(var(--panel) / <alpha-value>)",
        rule: "rgb(var(--rule) / <alpha-value>)",
        "rule-strong": "rgb(var(--rule-strong) / <alpha-value>)",
        bone: "rgb(var(--bone) / <alpha-value>)",
        dim: "rgb(var(--dim) / <alpha-value>)",
        faint: "rgb(var(--faint) / <alpha-value>)",
        lemon: "rgb(var(--lemon) / <alpha-value>)",
        tuple: "rgb(var(--tuple) / <alpha-value>)",
        "tuple-ink": "rgb(var(--tuple-ink) / <alpha-value>)",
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
