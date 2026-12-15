/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // MANA'A AI × Cybersecurity palette: Cyber Black / Dark Navy surfaces, AI Violet primary, Cyber Cyan secondary.
        navy: "#070A12",          // Cyber Black (page background)
        deep: "#0B1020",          // section band
        surface: "#111827",       // Dark Navy (panels)
        raised: "#172036",
        line: "#232C47",
        violet: { DEFAULT: "#8B5CF6", deep: "#6D28D9", soft: "#8B5CF61f" },
        purple: "#6D28D9",       // Deep Purple
        lavender: "#A78BFA",
        cyan: { DEFAULT: "#22D3EE", soft: "#22D3EE1a" },
        success: "#34D399",       // only for verified / passed states
        ink: "#F8FAFC",
        muted: "#9AA6BD",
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
