// Original MANA'A mark: a shield whose interior is a pair of code brackets with a slash — protection around code.
export function LogoMark({ size = 32, title }: { size?: number; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d="M32 4 8 13v17c0 15 10 25.5 24 30 14-4.5 24-15 24-30V13L32 4Z" fill="#111E30" stroke="#31D9AD" strokeWidth="4" strokeLinejoin="round" />
      <path d="m25 24-7 8 7 8M39 24l7 8-7 8" fill="none" stroke="#31D9AD" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34.5 22 29.5 42" stroke="#0EA5A5" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ lang }: { lang: "en" | "ar" }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={30} />
      <span className="flex flex-col leading-none">
        <span className="text-[1.05rem] font-bold tracking-[0.02em] text-ink">{lang === "ar" ? "مناعة" : "MANA'A"}</span>
        <span className="mt-1 text-[0.7rem] text-muted">{lang === "ar" ? "MANA'A" : "مناعة"}</span>
      </span>
    </span>
  );
}
