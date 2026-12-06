/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#080F1C",
        surface: "#111E30",
        raised: "#16263C",
        line: "#1E2E45",
        emerald: { DEFAULT: "#31D9AD", deep: "#1FA985" },
        teal: "#0EA5A5",
        ink: "#F1F5F9",
        muted: "#94A3B8",
        sev: { critical: "#EF6666", high: "#F6AA61", medium: "#E4C265", low: "#72A9EB", info: "#94A3B8" },
      },
      fontFamily: {
        // English UI: Inter (Arabic glyphs fall back to IBM Plex Sans Arabic). Arabic UI: see index.css [lang="ar"].
        sans: ["Inter", '"IBM Plex Sans Arabic"', "system-ui", "sans-serif"],
        arabic: ['"IBM Plex Sans Arabic"', "Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      fontSize: {
        // modular scale ~1.25
        xs: ["0.8rem", "1.15rem"], sm: ["0.875rem", "1.35rem"], base: ["1rem", "1.6rem"], lg: ["1.25rem", "1.8rem"],
        xl: ["1.5625rem", "2.1rem"], "2xl": ["1.953rem", "2.4rem"], "3xl": ["2.441rem", "2.85rem"], "4xl": ["3.052rem", "3.3rem"],
      },
    },
  },
  plugins: [],
};
