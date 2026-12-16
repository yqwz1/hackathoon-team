// Animated background for the hero: a quiet neural network laid over circuit traces.
// Signals travel along connections (violet for reasoning, cyan for verified output) and the pointer acts as a soft
// light that brightens nearby nodes. Canvas 2D, capped device-pixel ratio, paused when off screen or in a hidden tab,
// and drawn once (static) when the user prefers reduced motion.
//
// Performance: glows are pre-rendered sprites (no gradient objects per frame), connections and nodes are stroked and
// filled in a few batched paths, and on phones, touch screens and low-core devices a "lite" profile renders at 1x,
// draws a slightly sparser network and animates at 30 fps. The first frame is drawn immediately (static), and the
// animation starts only once the browser is idle after load, so it never competes with the first paint.
import { useEffect, useRef } from "react";
import { reducedMotion } from "../lib/motion";

type Node = { ax: number; ay: number; x: number; y: number; ph: number; r: number };
type Pulse = { e: number; t: number; sp: number; cyan: boolean };

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function glowSprite(rgb: string, size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, `rgba(${rgb},0.85)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  return c;
}

const isLite = () => {
  if (typeof window === "undefined") return false;
  const cores = navigator.hardwareConcurrency || 8;
  return window.innerWidth < 768 || cores <= 4 || window.matchMedia("(pointer: coarse)").matches;
};

export function NeuralField({ className = "", density = 1 }: { className?: string; density?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const lite = isLite();
    const frameMs = lite ? 1000 / 30 : 0;
    const R = rng(7);
    let W = 0, H = 0, dpr = 1;
    let nodes: Node[] = [], edges: [number, number][] = [], pulses: Pulse[] = [];
    let traces: Path2D | null = null;
    const mouse = { x: -9999, y: -9999, k: 0 };
    const SPR = 20;
    const violet = glowSprite("167,139,250", SPR * 2), cyan = glowSprite("34,211,238", SPR * 2);

    const build = () => {
      const r = cv.getBoundingClientRect();
      W = r.width; H = r.height; dpr = lite ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const step = 96 / (density * (lite ? 0.85 : 1));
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
      const maxPulses = lite ? 16 : 28;
      pulses = Array.from({ length: Math.min(maxPulses, Math.round(edges.length / 6)) }, () => ({ e: Math.floor(R() * edges.length), t: R(), sp: 0.15 + R() * 0.35, cyan: R() < 0.3 }));
    };

    let last = 0;
    const draw = (time: number) => {
      const t = time / 1000;
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016;
      last = time;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (traces) { ctx.strokeStyle = "rgba(167,139,250,0.05)"; ctx.lineWidth = 1; ctx.stroke(traces); }
      mouse.k += ((mouse.x > -999 ? 1 : 0) - mouse.k) * 0.06;
      for (const n of nodes) { n.x = n.ax + Math.sin(t * 0.35 + n.ph) * 5; n.y = n.ay + Math.cos(t * 0.3 + n.ph * 1.3) * 4; }
      const lit = mouse.k > 0.01;
      const near = (x: number, y: number) => lit ? mouse.k * Math.max(0, 1 - Math.hypot(x - mouse.x, y - mouse.y) / 260) : 0;

      // connections: one batched path at the base alpha, then only the pointer-lit ones drawn again on top
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(167,139,250,0.07)";
      ctx.beginPath();
      for (const [i, j] of edges) { const a = nodes[i], b = nodes[j]; ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      ctx.stroke();
      if (lit) {
        for (const [i, j] of edges) {
          const a = nodes[i], b = nodes[j];
          const l = near((a.x + b.x) / 2, (a.y + b.y) / 2);
          if (l <= 0.02) continue;
          ctx.strokeStyle = `rgba(167,139,250,${l * 0.32})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }

      // signals travelling along connections: pre-rendered glow sprites
      ctx.globalCompositeOperation = "lighter";
      for (const p of pulses) {
        p.t += p.sp * dt;
        if (p.t >= 1) { p.t = 0; p.e = Math.floor(Math.random() * edges.length); p.cyan = Math.random() < 0.3; }
        const [i, j] = edges[p.e] ?? [0, 0]; const a = nodes[i], b = nodes[j];
        if (!a || !b) continue;
        ctx.globalAlpha = Math.sin(p.t * Math.PI);
        ctx.drawImage(p.cyan ? cyan : violet, a.x + (b.x - a.x) * p.t - SPR / 2, a.y + (b.y - a.y) * p.t - SPR / 2, SPR, SPR);
      }
      ctx.globalAlpha = 1;

      // nodes: batched into four brightness bands; pointer-lit nodes drawn individually
      const bands: Path2D[] = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      for (const n of nodes) {
        const l = near(n.x, n.y);
        if (l > 0.02) {
          ctx.fillStyle = `rgba(167,139,250,${0.4 + l * 0.6})`;
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r + l * 1.6, 0, 7); ctx.fill();
          continue;
        }
        const tw = 0.5 + 0.5 * Math.sin(t * 1.1 + n.ph * 3);
        const band = bands[Math.min(3, Math.floor(tw * 4))];
        band.moveTo(n.x + n.r, n.y); band.arc(n.x, n.y, n.r, 0, 7);
      }
      bands.forEach((b, k) => { ctx.fillStyle = `rgba(167,139,250,${0.22 + ((k + 0.5) / 4) * 0.18})`; ctx.fill(b); });
      ctx.globalCompositeOperation = "source-over";
    };

    build();
    draw(0);   // static first frame: the hero never shows an empty background
    let raf = 0, running = false, visible = true, ready = false, prev = 0;
    const loop = (time: number) => {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      if (frameMs && time - prev < frameMs - 1) return;
      prev = time;
      draw(time);
    };
    const startLoop = () => { if (running || !ready || reducedMotion() || !visible || document.hidden) return; running = true; last = 0; raf = requestAnimationFrame(loop); };
    const stopLoop = () => { running = false; cancelAnimationFrame(raf); };

    // begin animating only once the page has loaded and the main thread is idle
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    let idleId = 0, timer = 0;
    const arm = () => {
      const go = () => { ready = true; startLoop(); };
      if (w.requestIdleCallback) idleId = w.requestIdleCallback(go, { timeout: 1200 }); else timer = window.setTimeout(go, 300);
    };
    if (document.readyState === "complete") arm(); else window.addEventListener("load", arm, { once: true });

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) startLoop(); else stopLoop(); });
    io.observe(cv);
    const onVis = () => (document.hidden ? stopLoop() : startLoop());
    document.addEventListener("visibilitychange", onVis);
    const ro = new ResizeObserver(() => { build(); if (!running) draw(performance.now()); });
    ro.observe(cv);
    const host = cv.parentElement ?? cv;
    const onMove = (e: PointerEvent) => { if (e.pointerType === "touch") return; const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999; };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    return () => {
      stopLoop(); io.disconnect(); ro.disconnect();
      window.removeEventListener("load", arm);
      if (idleId && w.cancelIdleCallback) w.cancelIdleCallback(idleId);
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
      host.removeEventListener("pointermove", onMove); host.removeEventListener("pointerleave", onLeave);
    };
  }, [density]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
