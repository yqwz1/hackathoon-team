// Landing centerpiece: a security shield built from circuit traces, with a neural network inside that narrows to a
// single cyan output node (the same idea as the logo). Purely illustrative: it shows no numbers or scan results.
const SHIELD = "M280 26 L470 96 V246 C470 368 392 452 280 494 C168 452 90 368 90 246 V96 Z";
const LAYERS: [number, number][][] = [
  [[190, 140], [250, 128], [310, 128], [370, 140]],
  [[170, 210], [225, 200], [280, 196], [335, 200], [390, 210]],
  [[215, 276], [280, 270], [345, 276]],
  [[280, 340]],
];
// Circuit traces: orthogonal runs with 45° bends ending in vias, entering the shield from its edges.
const TRACES = [
  "M90 170 H138 L156 188 H176", "M470 170 H422 L404 188 H384", "M110 300 H160 L182 278 H206", "M450 300 H400 L378 278 H354",
  "M280 26 V70 L262 88 V112", "M150 382 H196 L222 356 H252", "M410 382 H364 L338 356 H308", "M280 494 V420 L298 402 V366",
];
const VIAS: [number, number][] = [[176, 188], [384, 188], [206, 278], [354, 278], [262, 112], [252, 356], [308, 356], [298, 366]];

export function HeroVisual() {
  const edges: { a: [number, number]; b: [number, number]; out: boolean }[] = [];
  LAYERS.forEach((layer, li) => {
    if (li === LAYERS.length - 1) return;
    layer.forEach((a) => LAYERS[li + 1].forEach((b) => edges.push({ a, b, out: li === LAYERS.length - 2 })));
  });
  return (
    <svg viewBox="0 0 560 520" className="h-auto w-full" aria-hidden focusable="false">
      <defs>
        <linearGradient id="hv-edge" x1="90" y1="26" x2="470" y2="494" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#A78BFA" /><stop offset="0.55" stopColor="#8B5CF6" /><stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
        <radialGradient id="hv-core" cx="280" cy="240" r="230" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8B5CF6" stopOpacity="0.28" /><stop offset="0.6" stopColor="#8B5CF6" stopOpacity="0.06" /><stop offset="1" stopColor="#8B5CF6" stopOpacity="0" />
        </radialGradient>
        <clipPath id="hv-clip"><path d={SHIELD} /></clipPath>
        <linearGradient id="hv-scan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#22D3EE" stopOpacity="0" /><stop offset="0.85" stopColor="#22D3EE" stopOpacity="0.16" /><stop offset="1" stopColor="#22D3EE" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      {/* orbit: one slow dashed ring, the only continuous motion besides the node pulse */}
      <circle cx="280" cy="260" r="246" fill="none" stroke="#8B5CF6" strokeOpacity="0.22" strokeDasharray="2 10" className="ring-spin motion-reduce:animate-none" />
      <circle cx="280" cy="260" r="226" fill="none" stroke="#22D3EE" strokeOpacity="0.08" />
      <path d={SHIELD} fill="#0E1424" />
      <path d={SHIELD} fill="url(#hv-core)" />
      <g clipPath="url(#hv-clip)">
        {/* fine grid inside the shield */}
        <g stroke="#A78BFA" strokeOpacity="0.05">
          {Array.from({ length: 14 }, (_, i) => <line key={`v${i}`} x1={90 + i * 30} y1="20" x2={90 + i * 30} y2="500" />)}
          {Array.from({ length: 17 }, (_, i) => <line key={`h${i}`} x1="80" y1={26 + i * 30} x2="480" y2={26 + i * 30} />)}
        </g>
        <g fill="none" stroke="#A78BFA" strokeOpacity="0.32" strokeWidth="1.4" strokeLinejoin="round">
          {TRACES.map((d) => <path key={d} d={d} />)}
        </g>
        {/* scanning pass: a soft cyan band that travels down the shield */}
        <g className="shield-scan motion-reduce:hidden"><rect x="80" y="-90" width="400" height="90" fill="url(#hv-scan)" /><line x1="80" x2="480" y1="0" y2="0" stroke="#22D3EE" strokeOpacity="0.6" /></g>
        {VIAS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.2" fill="#070A12" stroke="#A78BFA" strokeOpacity="0.6" strokeWidth="1.4" />)}
      </g>
      <path d={SHIELD} fill="none" stroke="url(#hv-edge)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M280 48 L452 111 V246 C452 356 382 432 280 472 C178 432 108 356 108 246 V111 Z" fill="none" stroke="#A78BFA" strokeOpacity="0.16" />
      {/* neural network */}
      <g strokeLinecap="round">
        {edges.map(({ a, b, out }, i) => (
          <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={out ? "#22D3EE" : "#A78BFA"} strokeOpacity={out ? 0.55 : 0.2} strokeWidth={out ? 1.6 : 1} />
        ))}
      </g>
      {LAYERS.slice(0, -1).map((layer, li) => layer.map(([x, y], ni) => (
        <g key={`${li}-${ni}`} className="node-pulse motion-reduce:animate-none" style={{ animationDelay: `${(li * 0.45 + ni * 0.18).toFixed(2)}s` }}>
          <circle cx={x} cy={y} r="11" fill="#8B5CF6" fillOpacity="0.12" />
          <circle cx={x} cy={y} r="5.5" fill={li === 1 ? "#A78BFA" : "#8B5CF6"} />
        </g>
      )))}
      <circle cx="280" cy="340" r="22" fill="#22D3EE" fillOpacity="0.1" />
      <circle cx="280" cy="340" r="11" fill="#22D3EE" />
      <circle cx="280" cy="340" r="4.5" fill="#070A12" />
    </svg>
  );
}
