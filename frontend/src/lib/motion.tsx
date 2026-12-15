// Motion helpers: scroll reveals, count-up numbers and pointer-following light.
// Everything respects prefers-reduced-motion and uses transforms/opacity only, so it stays on the compositor.
import { createElement, useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Automated browsers (screenshots, end-to-end tests) and reduced-motion users get the final state at once, so a
 *  full-page capture never shows half-revealed sections. */
export const instant = () => reducedMotion() || (typeof navigator !== "undefined" && navigator.webdriver === true);

/** Fades and lifts its content in once it scrolls into view. `delay` in ms staggers siblings. */
export function Reveal({ as = "div", delay = 0, className = "", children, style, ...rest }:
  { as?: ElementType; delay?: number; className?: string; children: ReactNode; style?: CSSProperties } & Record<string, unknown>) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (instant() || !("IntersectionObserver" in window)) { setShown(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return createElement(as, { ref, className: `reveal ${shown ? "is-in" : ""} ${className}`, style: { ...style, transitionDelay: `${delay}ms` }, ...rest }, children);
}

/** Counts from 0 to `value` when first visible. Non-numeric values render as they are. */
export function CountUp({ value, decimals = 0, suffix = "", duration = 1400, className }:
  { value: number; decimals?: number; suffix?: string; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [v, setV] = useState(instant() ? value : 0);
  useEffect(() => {
    const el = ref.current;
    if (!el || instant()) { setV(value); return; }
    let raf = 0;
    const run = () => {
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / duration);
        setV(value * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value, duration]);
  return <span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>{v.toFixed(decimals)}{suffix}</span>;
}

/** Writes the pointer position into --mx / --my (px) on the element, for spotlight borders and lighting. */
export function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || !window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    };
    el.addEventListener("pointermove", onMove);
    return () => { el.removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); };
  }, []);
  return ref;
}

/** Subtle 3D tilt and parallax towards the pointer (max a few degrees). Writes --rx / --ry / --px / --py. */
export function useTilt<T extends HTMLElement>(strength = 6) {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || !window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    const host = el.parentElement ?? el;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = host.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", `${(x * strength).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${(-y * strength).toFixed(2)}deg`);
        el.style.setProperty("--px", x.toFixed(3));
        el.style.setProperty("--py", y.toFixed(3));
      });
    };
    const reset = () => { ["--ry", "--rx"].forEach((p) => el.style.setProperty(p, "0deg")); ["--px", "--py"].forEach((p) => el.style.setProperty(p, "0")); };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", reset);
    return () => { host.removeEventListener("pointermove", onMove); host.removeEventListener("pointerleave", reset); cancelAnimationFrame(raf); };
  }, [strength]);
  return ref;
}
