// MANA'A mark: a protective shield whose interior is a small neural network (3 → 2 → 1 nodes) that narrows to the
// shield's tip. Protection (shield), artificial intelligence (layers of connected nodes) and a single trusted outcome
// (the cyan output node). Drawn on a 64-unit grid so it stays legible at 16 px.
import { useId } from "react";

const IN = [[21, 21], [32, 19], [43, 21]] as const;
const HID = [[25.5, 32], [38.5, 32]] as const;
const OUT = [32, 44] as const;

export function LogoMark({ size = 32, title }: { size?: number; title?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id={`g${id}`} x1="10" y1="6" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#A78BFA" /><stop offset="0.55" stopColor="#8B5CF6" /><stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      <path d="M32 4 9 12.5v17C9 45 18.5 55.5 32 60c13.5-4.5 23-15 23-30.5v-17L32 4Z" fill="#111827" stroke={`url(#g${id})`} strokeWidth="3.5" strokeLinejoin="round" />
      <g stroke="#A78BFA" strokeOpacity="0.75" strokeWidth="1.6" strokeLinecap="round">
        {IN.flatMap(([x, y]) => HID.map(([hx, hy]) => <line key={`${x}${hx}`} x1={x} y1={y} x2={hx} y2={hy} />))}
        {HID.map(([x, y]) => <line key={`o${x}`} x1={x} y1={y} x2={OUT[0]} y2={OUT[1]} stroke="#22D3EE" strokeOpacity="0.9" />)}
      </g>
      {IN.map(([x, y]) => <circle key={`i${x}`} cx={x} cy={y} r="3" fill="#8B5CF6" />)}
      {HID.map(([x, y]) => <circle key={`h${x}`} cx={x} cy={y} r="3.2" fill="#A78BFA" />)}
      <circle cx={OUT[0]} cy={OUT[1]} r="4.4" fill="#22D3EE" />
      <circle cx={OUT[0]} cy={OUT[1]} r="1.7" fill="#070A12" />
    </svg>
  );
}

export function Wordmark({ lang }: { lang: "en" | "ar" }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={32} />
      <span className="flex flex-col leading-none">
        <span className="text-[1.08rem] font-bold tracking-[0.03em] text-ink">{lang === "ar" ? "مناعة" : "MANA'A"}</span>
        <span className="mt-1 text-[0.7rem] text-lavender/80">{lang === "ar" ? "MANA'A" : "مناعة"}</span>
      </span>
    </span>
  );
}
