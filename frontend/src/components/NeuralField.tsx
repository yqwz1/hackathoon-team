// Animated background for the hero: a quiet neural network laid over circuit traces.
// Signals travel along connections (violet for reasoning, cyan for verified output) and the pointer acts as a soft
// light that brightens nearby nodes. Canvas 2D, capped device-pixel ratio, paused when off screen or in a hidden tab,
// and drawn once (static) when the user prefers reduced motion.
import { useEffect, useRef } from "react";
import { reducedMotion } from "../lib/motion";

type Node = { ax: number; ay: number; x: number; y: number; ph: number; r: number };
type Pulse = { e: number; t: number; sp: number; cyan: boolean };

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function NeuralField({ className = "", density = 1 }: { className?: string; density?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const R = rng(7);
    let W = 0, H = 0, dpr = 1;
    let nodes: Node[] = [], edges: [number, number][] = [], pulses: Pulse[] = [];
    let traces: Path2D | null = null;
    const mouse = { x: -9999, y: -9999, k: 0 };

    const build = () => {
      const r = cv.getBoundingClientRect();
      W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const step = 96 / density;
      nodes = [];
      for (let y = step * 0.5; y < H + step; y += step * 0.86)
        for (let x = step * 0.5; x < W + step; x += step) {
          if (R() < 0.28) continue;
          const ax = x + (R() - 0.5) * step * 0.7, ay = y + (R() - 0.5) * step * 0.6;
          nodes.push({ ax, ay, x: ax, y: ay, ph: R() * Math.PI * 2, r: 1.2 + R() * 1.6 });
        }
      edges = [];
      const max = step * 1.35;
      nodes.forEach((a, i) => nodes.forEach((b, j) => {
        if (j <= i) return;
        const d = Math.hypot(a.ax - b.ax, a.ay - b.ay);
        if (d < max && R() < 0.55) edges.push([i, j]);
      }));
      // orthogonal circuit traces with 45° bends, drawn once
      traces = new Path2D();
      const g = 48;
      for (let k = 0; k < Math.round((W * H) / 26000); k++) {
        let x = Math.round((R() * W) / g) * g, y = Math.round((R() * H) / g) * g;
        traces.moveTo(x, y);
        let dir = Math.floor(R() * 4);
        for (let s = 0; s < 3 + Math.floor(R() * 3); s++) {
          const L = g * (1 + Math.floor(R() * 3));
          const dx = [1, 0, -1, 0][dir], dy = [0, 1, 0, -1][dir];
          x += dx * L; y += dy * L; traces.lineTo(x, y);
          const bend = g * 0.5; x += dx * bend + (dir % 2 === 0 ? 0 : bend); y += dy * bend + (dir % 2 === 0 ? bend : 0); traces.lineTo(x, y);
          dir = (dir + (R() < 0.5 ? 1 : 3)) % 4;
        }
      }
      pulses = Array.from({ length: Math.min(28, Math.round(edges.length / 6)) }, () => ({ e: Math.floor(R() * edges.length), t: R(), sp: 0.15 + R() * 0.35, cyan: R() < 0.3 }));
    };

    const draw = (time: number) => {
      const t = time / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (traces) { ctx.strokeStyle = "rgba(167,139,250,0.05)"; ctx.lineWidth = 1; ctx.stroke(traces); }
      mouse.k += ((mouse.x > -999 ? 1 : 0) - mouse.k) * 0.06;
      for (const n of nodes) { n.x = n.ax + Math.sin(t * 0.35 + n.ph) * 5; n.y = n.ay + Math.cos(t * 0.3 + n.ph * 1.3) * 4; }
      const near = (x: number, y: number) => mouse.k * Math.max(0, 1 - Math.hypot(x - mouse.x, y - mouse.y) / 260);
      ctx.lineWidth = 1;
      for (const [i, j] of edges) {
        const a = nodes[i], b = nodes[j];
        const l = near((a.x + b.x) / 2, (a.y + b.y) / 2);
        ctx.strokeStyle = `rgba(167,139,250,${0.07 + l * 0.32})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.globalCompositeOperation = "lighter";
      for (const p of pulses) {
        p.t += p.sp * 0.016;
        if (p.t >= 1) { p.t = 0; p.e = Math.floor(Math.random() * edges.length); p.cyan = Math.random() < 0.3; }
        const [i, j] = edges[p.e] ?? [0, 0]; const a = nodes[i], b = nodes[j];
        if (!a || !b) continue;
        const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t;
        const fade = Math.sin(p.t * Math.PI);
        const col = p.cyan ? "34,211,238" : "167,139,250";
        const gr = ctx.createRadialGradient(x, y, 0, x, y, 10);
        gr.addColorStop(0, `rgba(${col},${0.85 * fade})`); gr.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill();
      }
      for (const n of nodes) {
        const l = near(n.x, n.y);
        const tw = 0.5 + 0.5 * Math.sin(t * 1.1 + n.ph * 3);
        ctx.fillStyle = `rgba(167,139,250,${0.22 + tw * 0.18 + l * 0.6})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + l * 1.6, 0, 7); ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    };

    build();
    let raf = 0, running = false, visible = true;
    const loop = (time: number) => { draw(time); if (running) raf = requestAnimationFrame(loop); };
    const startLoop = () => { if (running || reducedMotion() || !visible || document.hidden) return; running = true; raf = requestAnimationFrame(loop); };
    const stopLoop = () => { running = false; cancelAnimationFrame(raf); };
    if (reducedMotion()) draw(0); else startLoop();

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) startLoop(); else stopLoop(); });
    io.observe(cv);
    const onVis = () => (document.hidden ? stopLoop() : startLoop());
    document.addEventListener("visibilitychange", onVis);
    const ro = new ResizeObserver(() => { build(); if (!running) draw(performance.now()); });
    ro.observe(cv);
    const host = cv.parentElement ?? cv;
    const onMove = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999; };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    return () => { stopLoop(); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", onVis); host.removeEventListener("pointermove", onMove); host.removeEventListener("pointerleave", onLeave); };
  }, [density]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
