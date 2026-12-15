// Live scan visual. Every node is one real pipeline stage from the server; nothing here is decorative data.
// done = violet, running = cyan (pulsing), failed = red, pending = outline. The sweep only turns while the scan runs.
export function ScanVisual({ total, done, running, failed, completed }: { total: number; done: number; running: boolean; failed: boolean; completed: boolean }) {
  const cx = 160, cy = 160, r = 118;
  const nodes = Array.from({ length: Math.max(total, 1) }, (_, i) => {
    const a = (-90 + (360 / Math.max(total, 1)) * i) * (Math.PI / 180);
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), i };
  });
  const shield = "M160 96 L206 113 V150 C206 182 186 205 160 216 C134 205 114 182 114 150 V113 Z";
  return (
    <svg viewBox="0 0 320 320" className="h-auto w-full max-w-[320px]" aria-hidden focusable="false">
      <defs>
        <linearGradient id="sv-edge" x1="114" y1="96" x2="206" y2="216" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#A78BFA" /><stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
        <radialGradient id="sv-sweep" cx="160" cy="160" r="140" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#22D3EE" stopOpacity="0.22" /><stop offset="1" stopColor="#22D3EE" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r + 22} fill="#8B5CF6" fillOpacity="0.05" className={running ? "glow-pulse" : ""} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#232C47" />
      {/* progress arc: grows smoothly as each real stage completes */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="url(#sv-edge)" strokeWidth="2.5" strokeLinecap="round"
        strokeDasharray={2 * Math.PI * r} strokeDashoffset={2 * Math.PI * r * (1 - Math.min(done, total) / Math.max(total, 1))}
        transform={`rotate(-90 ${cx} ${cy})`} style={{ transition: "stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1)" }} opacity={done > 0 ? 1 : 0} />
      <circle cx={cx} cy={cy} r={r - 34} fill="none" stroke="#232C47" strokeDasharray="2 6" />
      {running && (
        <path d={`M${cx} ${cy} L${cx} ${cy - 140} A140 140 0 0 1 ${cx + 99} ${cy - 99} Z`} fill="url(#sv-sweep)" className="ring-spin motion-reduce:hidden" style={{ transformOrigin: "160px 160px", transformBox: "view-box", animationDuration: "4s" }} />
      )}
      {nodes.map(({ x, y, i }) => (
        <line key={`l${i}`} x1={cx} y1={cy} x2={x} y2={y} stroke={i < done ? "#8B5CF6" : "#232C47"} strokeOpacity={i < done ? 0.55 : 1} strokeWidth="1.2" />
      ))}
      <path d={shield} fill="#0E1424" stroke="url(#sv-edge)" strokeWidth="2.5" strokeLinejoin="round" />
      <text x={cx} y={cy + 8} textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="22" fill={failed ? "#EF6666" : completed ? "#34D399" : "#F8FAFC"}>{done}/{total}</text>
      {nodes.map(({ x, y, i }) => {
        const isDone = i < done, isCur = running && i === done, isFail = failed && i === done;
        const fill = isFail ? "#EF6666" : isDone ? "#8B5CF6" : isCur ? "#22D3EE" : "#070A12";
        const stroke = isFail ? "#EF6666" : isDone ? "#A78BFA" : isCur ? "#22D3EE" : "#3A4566";
        return (
          <g key={`n${i}`}>
            {isCur && <circle cx={x} cy={y} r="15" fill="#22D3EE" fillOpacity="0.15" className="node-pulse motion-reduce:animate-none" />}
            <circle cx={x} cy={y} r="8.5" fill={fill} stroke={stroke} strokeWidth="2" />
            {isDone && <path d={`M${x - 3.6} ${y} l2.4 2.6 l4.8 -5.2`} fill="none" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}
          </g>
        );
      })}
    </svg>
  );
}
