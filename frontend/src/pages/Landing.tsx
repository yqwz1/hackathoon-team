import {
  ArrowDown, BookOpen, BrainCircuit, Check, FileCheck2, FileSearch, Info, KeyRound, Loader2, Network, Package, Pause, Play,
  ScanLine, ShieldCheck, Sparkles, Table2, Wrench, type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HeroVisual } from "../components/HeroVisual";
import { NeuralField } from "../components/NeuralField";
import { CodeWindow, DiffView, EvidenceLines } from "../components/ui";
import { useConfig } from "../components/ConfigContext";
import { useAsync } from "../components/useAsync";
import { SITE } from "../content/site";
import { get, post } from "../lib/api";
import { prefetchResults, prefetchWhenIdle } from "../lib/chunks";
import { useI18n } from "../lib/i18n";
import { CountUp, Reveal, instant, useSpotlight, useTilt } from "../lib/motion";
import type { ScanSummary } from "../lib/types";

// Verbatim excerpt of demo/shopfront-vulnerable/src/server/utils/hash.js and MANA'A's reviewed template fix.
const HERO_LINES = [
  { line: 5, text: "function hashToken(value) {" },
  { line: 6, text: '  return crypto.createHash("md5").update(String(value)).digest("hex");', highlight: true },
  { line: 7, text: "}" },
];
const HERO_DIFF = `@@ -6 +6 @@ hash.js
-  return crypto.createHash("md5").update(String(value)).digest("hex");
+  return crypto.createHash("sha256").update(String(value)).digest("hex");
`;

export function useStartDemo() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inflight = useRef(false);   // blocks double clicks before React re-renders the disabled button
  const start = async (demo = "nakhla-market") => {
    if (inflight.current) return;
    inflight.current = true; setBusy(true); setErr(null);
    prefetchResults();
    try {
      const s = await post<ScanSummary>(`/api/scans/demo/${demo}`);
      nav(`/scan/${s.id}/progress`, { state: { reused: !!s.reused } });
    } catch (e) { setErr((e as Error).message); setBusy(false); inflight.current = false; }
  };
  return { start, busy, err };
}

interface EvalRun { id: string; precision: number | null; recall: number | null; f1: number | null; fixture_files: number; labelled_positives: number; rules_evaluated?: number; ruleset: string }
interface Evidence { headline: string; runs: EvalRun[] }

function SectionHead({ id, title, lead, center }: { id: string; title: string; lead?: string; center?: boolean }) {
  return (
    <Reveal className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <h2 id={id} className="text-[1.75rem] font-semibold leading-tight tracking-[-0.015em] sm:text-[2.25rem] [html[lang=ar]_&]:leading-[1.45] [html[lang=ar]_&]:tracking-normal">{title}</h2>
      {lead && <p className="mt-4 text-lg leading-8 text-muted">{lead}</p>}
    </Reveal>
  );
}

/* ── 1. Hero ──────────────────────────────────────────────────────────────────────────────────── */
function Hero({ start, busy, err }: ReturnType<typeof useStartDemo>) {
  const { t, lang } = useI18n();
  const S = SITE[lang];
  const { cfg: cs, uploadsEnabled } = useConfig();
  const [showFix, setShowFix] = useState(false);
  useEffect(() => { const id = setTimeout(() => setShowFix(true), instant() ? 0 : 2400); return () => clearTimeout(id); }, []);
  const light = useSpotlight<HTMLElement>();
  const tilt = useTilt<HTMLDivElement>(5);

  return (
    <section ref={light} aria-labelledby="hero-h" className="spot-host relative isolate overflow-hidden">
      {/* layered backdrop: neural field, pointer light, horizon glow */}
      <NeuralField className="opacity-90 [mask-image:radial-gradient(ellipse_at_center,#000_45%,transparent_78%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(900px_circle_at_var(--mx,70%)_var(--my,35%),rgba(109,40,217,.22),transparent_60%)] transition-[background] duration-300" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-t from-navy to-transparent" />

      <div className="mx-auto grid min-h-[100svh] max-w-7xl grid-cols-1 items-center gap-14 px-5 pb-20 pt-[7rem] sm:px-8 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] lg:gap-10 lg:pt-[5.5rem]">
        <div className="hero-rise min-w-0">
          <p style={{ "--i": 0 } as React.CSSProperties} className="inline-flex items-center gap-2.5 rounded-full border border-violet/35 bg-violet/10 py-1.5 pe-4 ps-3 text-sm text-lavender">
            <span aria-hidden className="live-dot h-1.5 w-1.5 rounded-full bg-cyan text-cyan" />{S.descriptor}
          </p>
          <h1 id="hero-h" style={{ "--i": 1 } as React.CSSProperties} className={lang === "ar"
            ? "mt-7 max-w-[20ch] text-[2.05rem] font-bold leading-[1.5] sm:text-[2.7rem]"
            : "mt-7 max-w-[17ch] text-[2.4rem] font-bold leading-[1.04] tracking-[-0.035em] sm:text-[3.6rem]"}>
            <span className="text-sheen">{t("landing.h1")}</span>
          </h1>
          <p style={{ "--i": 2 } as React.CSSProperties} className="mt-5 text-lg font-medium text-lavender">{t("tagline")}</p>
          <p style={{ "--i": 3 } as React.CSSProperties} className="mt-4 max-w-[56ch] text-[1.05rem] leading-8 text-muted">{t("landing.lead")}</p>
          <div style={{ "--i": 4 } as React.CSSProperties} className="mt-9 flex min-h-[3.25rem] flex-wrap gap-3">
            {cs.state === "loading" ? (
              <div role="status" aria-label={t("config.loading")} className="flex gap-3">
                <span className="h-[3.25rem] w-52 animate-pulse rounded-[6px] bg-raised" /><span className="h-[3.25rem] w-44 animate-pulse rounded-[6px] bg-raised" />
              </div>
            ) : uploadsEnabled ? (<>
              <Link to="/start" className="btn-primary px-6 py-3 text-base"><ScanLine size={18} aria-hidden />{t("landing.cta.scan")}</Link>
              <button className="btn-quiet px-5 py-3 text-base" onClick={() => start()} disabled={busy} data-testid="landing-demo">
                {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Play size={18} aria-hidden />}{t("landing.cta.demo")}
              </button>
            </>) : (<>
              <button className="btn-primary px-6 py-3 text-base shadow-[0_18px_50px_-18px_rgba(139,92,246,.9)]" onClick={() => start()} disabled={busy} data-testid="landing-demo">
                {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Play size={18} aria-hidden />}{t("landing.cta.demoPrimary")}
              </button>
              <Link to="/start" className="btn-quiet px-5 py-3 text-base"><ScanLine size={18} aria-hidden />{t("landing.cta.chooseDemo")}</Link>
            </>)}
          </div>
          {err && <p role="alert" className="mt-3 text-sm text-sev-critical">{err}</p>}
          <ul style={{ "--i": 5 } as React.CSSProperties} className="mt-7 flex flex-wrap gap-2 text-[0.8rem] text-muted" aria-label={t("landing.demoNote2")}>
            {S.heroChips.map((c) => (
              <li key={c} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/60 px-3 py-1">
                <Check size={13} className="text-cyan" aria-hidden />{c}
              </li>
            ))}
          </ul>
        </div>

        {/* Centerpiece: shield + neural network behind a real finding and its reviewed fix, tilting toward the pointer */}
        <figure className="hero-visual-in relative mx-auto w-full max-w-[600px] min-w-0">
          <div ref={tilt} className="tilt relative">
            <div aria-hidden className="parallax absolute -inset-x-6 -top-10 [--depth:-26px]">
              <div className="absolute inset-[18%] rounded-full bg-violet/25 blur-[56px] sm:blur-[80px] glow-pulse" />
              <HeroVisual />
            </div>
            <div className="parallax relative pt-[58%] [--depth:14px]">
              <div className="shadow-[0_40px_90px_-30px_rgba(0,0,0,.9),0_0_0_1px_rgba(167,139,250,.08)]">
                <CodeWindow file="src/server/utils/hash.js" scanning
                  badge={<span className="chip border-sev-medium/50 text-sev-medium">CWE-328</span>}>
                  <EvidenceLines lines={HERO_LINES} sev="medium" animate />
                  <div className={`grid transition-all duration-700 ease-out ${showFix ? "mt-3 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`} aria-hidden={!showFix}>
                    <div className="overflow-hidden"><DiffView diff={HERO_DIFF} /></div>
                  </div>
                </CodeWindow>
              </div>
              <div aria-hidden className={`parallax float-y absolute -top-5 end-4 hidden items-center gap-2 rounded-full border border-cyan/40 bg-navy/90 px-3 py-1.5 text-xs text-cyan shadow-lg backdrop-blur sm:flex [--depth:30px] transition-opacity duration-700 ${showFix ? "opacity-100" : "opacity-0"}`}>
                <ShieldCheck size={14} />{lang === "ar" ? "إصلاح مُراجَع" : "Reviewed fix"}
              </div>
            </div>
          </div>
          <figcaption className="mt-4 text-sm text-muted">{t("landing.hero.caption")}</figcaption>
        </figure>
      </div>
      <a href="#does" className="absolute bottom-6 start-1/2 hidden -translate-x-1/2 items-center gap-2 text-xs text-muted transition-colors hover:text-ink lg:flex rtl:translate-x-1/2">
        <ArrowDown size={14} className="float-y" aria-hidden />{S.heroScroll}
      </a>
    </section>
  );
}

/* ── 2. What MANA'A does ─────────────────────────────────────────────────────────────────────── */
function Does() {
  const { lang } = useI18n();
  const S = SITE[lang].does;
  const { cfg } = useConfig();
  const stats = [
    { v: cfg.config?.supported_rules.length ?? 15, l: S.stats.rules },
    { v: 4, l: S.stats.engines },
    { v: 2, l: S.stats.langs },
    { v: cfg.config?.demo_projects ?? 2, l: S.stats.demos },
  ];
  return (
    <section id="does" aria-labelledby="does-h" className="scroll-mt-24">
      <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-end">
        <SectionHead id="does-h" title={S.h} lead={S.lead} />
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-line bg-line">
          {stats.map((s, i) => (
            <Reveal key={i} delay={i * 90} className="bg-deep/95 p-6">
              <dd className="text-[2.6rem] font-semibold leading-none tracking-tight text-ink"><CountUp value={s.v} className="text-sheen" /></dd>
              <dt className="mt-3 text-sm leading-6 text-muted">{s.l}</dt>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ── 3. Core capabilities ────────────────────────────────────────────────────────────────────── */
const CAP_ICONS: Record<string, LucideIcon> = { detect: ScanLine, evidence: FileSearch, ai: BrainCircuit, fix: Wrench, map: Network, passport: FileCheck2 };

function CapCard({ k, title, d, i }: { k: string; title: string; d: string; i: number }) {
  const ref = useSpotlight<HTMLDivElement>();
  const Icon = CAP_ICONS[k];
  return (
    <Reveal delay={(i % 3) * 90}>
      <div ref={ref} className="spot lift panel h-full rounded-[10px] p-6">
        <span className="grid h-11 w-11 place-items-center rounded-[8px] border border-violet/40 bg-gradient-to-br from-purple/40 to-navy text-lavender shadow-[0_0_30px_-10px_rgba(139,92,246,.9)]">
          <Icon size={20} aria-hidden />
        </span>
        <h3 className="mt-5 text-lg font-semibold">{title}</h3>
        <p className="mt-2 leading-7 text-muted">{d}</p>
      </div>
    </Reveal>
  );
}

function Capabilities() {
  const { lang } = useI18n();
  const S = SITE[lang].caps;
  return (
    <section id="product" aria-labelledby="caps-h" className="scroll-mt-24">
      <SectionHead id="caps-h" title={S.h} lead={S.lead} />
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {S.items.map((c, i) => <CapCard key={c.k} k={c.k} title={c.t} d={c.d} i={i} />)}
      </div>
    </section>
  );
}

/* ── 4. How it works: an autoplaying, pausable stepper ───────────────────────────────────────── */
function StepVisual({ step }: { step: number }) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  if (step === 0) {
    const files = ["src/server/routes/products.js", "src/server/utils/hash.js", "src/components/Review.jsx", "supabase/migrations/001_init.sql", "package-lock.json"];
    const eng = ["Semgrep", "Gitleaks", "SQL", "OSV.dev"];
    return (
      <div className="relative overflow-hidden rounded-[8px] border border-line bg-navy/80 p-4" dir="ltr">
        <span aria-hidden className="scan-pass pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent via-cyan/10 to-transparent motion-reduce:hidden" />
        <ul className="space-y-2 font-mono text-[0.78rem]">
          {files.map((f, i) => (
            <li key={f} className="tab-in flex items-center justify-between gap-3 rounded-[4px] border border-line/70 bg-surface/50 px-3 py-2" style={{ animationDelay: `${i * 90}ms` }}>
              <span className="truncate text-ink/90">{f}</span><span className="shrink-0 text-cyan/80">●</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          {eng.map((e, i) => <span key={e} className="tab-in chip border-violet/40 text-lavender" style={{ animationDelay: `${400 + i * 110}ms` }}>{e}</span>)}
        </div>
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="rounded-[8px] border border-line bg-navy/80 p-5">
        <div className="tab-in flex flex-wrap items-center gap-2">
          <span className="chip border-sev-critical/50 text-sev-critical">{ar ? "حرجة" : "Critical"}</span>
          <span className="chip border-line text-muted" dir="ltr">CWE-89</span><span className="chip border-line text-muted" dir="ltr">OWASP A03</span>
        </div>
        <p className="tab-in mt-4 font-semibold" style={{ animationDelay: "120ms" }}>{ar ? "استعلام SQL مبني بدمج النصوص" : "SQL query built by joining strings"}</p>
        <p className="tab-in mt-2 text-sm leading-6 text-muted" style={{ animationDelay: "220ms" }}>
          {ar ? "يُدمج نص البحث مباشرة في الاستعلام، فيمكن لمدخلات مصممة بعناية أن تغيّر معناه وتقرأ بيانات لا يُفترض أن تظهر."
            : "The search text is joined straight into the query, so crafted input can change what the query does and read data it should not."}
        </p>
        <div className="tab-in mt-4 flex items-center gap-2 rounded-[6px] border border-violet/30 bg-violet/10 px-3 py-2 text-xs text-lavender" style={{ animationDelay: "340ms" }}>
          <Sparkles size={14} aria-hidden />{ar ? "مستند إلى نتيجة الفحص وقاعدة معرفة CWE وOWASP" : "Grounded in the scan finding and the CWE and OWASP knowledge base"}
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-[8px] border border-line bg-navy/80 p-4">
      <div className="tab-in"><DiffView diff={HERO_DIFF} /></div>
      <ol className="mt-4 space-y-2 text-sm">
        {(ar ? ["طُبّق الإصلاح على نسخة معزولة", "أُعيد الفحص بالمحركات نفسها", "النتيجة: لم تعد مكتشفة"] : ["Fix applied to an isolated copy", "Rescanned with the same engines", "Result: no longer detected"]).map((x, i) => (
          <li key={x} className="tab-in flex items-center gap-2.5" style={{ animationDelay: `${250 + i * 200}ms` }}>
            <span className={`grid h-5 w-5 place-items-center rounded-full ${i === 2 ? "bg-success/20 text-success" : "bg-cyan/15 text-cyan"}`}><Check size={12} aria-hidden /></span>
            <span className={i === 2 ? "text-success" : "text-ink/90"}>{x}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const STEP_MS = 7000;
function HowItWorks() {
  const { lang } = useI18n();
  const S = SITE[lang].how;
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(() => !instant());
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || !inView) return;
    const id = setTimeout(() => setStep((s) => (s + 1) % S.steps.length), STEP_MS);
    return () => clearTimeout(id);
  }, [step, playing, inView, S.steps.length]);
  const icons = [ScanLine, BrainCircuit, ShieldCheck];
  const cur = S.steps[step];
  const onKey = (e: React.KeyboardEvent) => {
    const dirn = lang === "ar" ? -1 : 1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); setStep((s) => (s + (e.key === "ArrowDown" ? 1 : dirn) + 3) % 3); setPlaying(false); }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); setStep((s) => (s - (e.key === "ArrowUp" ? 1 : dirn) + 3) % 3); setPlaying(false); }
  };
  return (
    <section ref={ref} id="how" aria-labelledby="how-h" className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHead id="how-h" title={S.h} lead={S.lead} />
        <button className="btn-ghost rounded-full border border-line px-4 text-sm" onClick={() => setPlaying((p) => !p)} aria-pressed={!playing}>
          {playing ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}{playing ? S.autoplay : S.resume}
        </button>
      </div>
      <Reveal className="mt-10 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div role="tablist" aria-label={S.h} aria-orientation="vertical" className="flex flex-col gap-3" onKeyDown={onKey}>
          {S.steps.map((s, i) => {
            const Icon = icons[i]; const on = i === step;
            return (
              <button key={i} role="tab" id={`how-tab-${i}`} aria-selected={on} aria-controls="how-panel" tabIndex={on ? 0 : -1}
                onClick={() => { setStep(i); setPlaying(false); }}
                className={`group relative overflow-hidden rounded-[10px] border p-5 text-start transition-all duration-500 ${on ? "border-violet/50 bg-gradient-to-br from-purple/25 via-surface/80 to-surface/60 shadow-[0_20px_50px_-30px_rgba(139,92,246,.9)]" : "border-line bg-surface/40 hover:border-lavender/30 hover:bg-surface/70"}`}>
                <span className="flex items-center gap-4">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[8px] border transition-colors ${on ? "border-cyan/50 bg-cyan/10 text-cyan" : "border-line bg-navy text-muted group-hover:text-lavender"}`}><Icon size={20} aria-hidden /></span>
                  <span>
                    <span className={`block text-xs text-muted ${lang === "ar" ? "" : "font-mono"}`} aria-hidden>{lang === "ar" ? `المرحلة ${i + 1}` : `Stage ${i + 1}`}</span>
                    <span className="mt-0.5 block text-lg font-semibold">{s.t}</span>
                  </span>
                </span>
                {/* progress of the autoplay for the active stage */}
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] bg-line/60">
                  {on && (playing
                    ? <span key={step} className={`progress-fill block h-full bg-gradient-to-r from-lavender to-cyan ${inView ? "" : "[animation-play-state:paused]"}`} style={{ animationDuration: `${STEP_MS}ms` }} />
                    : <span className="block h-full bg-gradient-to-r from-lavender to-cyan" />)}
                </span>
              </button>
            );
          })}
        </div>
        <div id="how-panel" role="tabpanel" aria-labelledby={`how-tab-${step}`} className="panel-accent relative overflow-hidden rounded-[12px] p-6 sm:p-8">
          <div key={step} className="tab-in grid gap-6 xl:grid-cols-[1fr_1fr]">
            <div>
              <h3 className="text-xl font-semibold">{cur.t}</h3>
              <p className="mt-3 leading-7 text-muted">{cur.d}</p>
              <ul className="mt-5 space-y-2.5 text-sm">
                {cur.points.map((p) => <li key={p} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-cyan" aria-hidden />{p}</li>)}
              </ul>
            </div>
            <StepVisual step={step} />
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ── 5. Why AI code needs review ─────────────────────────────────────────────────────────────── */
function Why() {
  const { lang } = useI18n();
  const S = SITE[lang].why;
  return (
    <section aria-labelledby="why-h" className="relative">
      <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="lg:sticky lg:top-28 lg:self-start"><SectionHead id="why-h" title={S.h} lead={S.lead} /></div>
        <ul className="divide-y divide-line border-y border-line">
          {S.items.map((it, i) => (
            <Reveal as="li" key={it.t} delay={i * 70} className="group grid gap-2 py-7 sm:grid-cols-[14rem_1fr] sm:gap-8">
              <h3 className="flex items-start gap-3 text-lg font-semibold">
                <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-lavender transition-transform duration-500 group-hover:rotate-[225deg] group-hover:bg-cyan" />{it.t}
              </h3>
              <p className="leading-7 text-muted">{it.d}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── 6. Product experience preview ───────────────────────────────────────────────────────────── */
function Preview() {
  const { lang } = useI18n();
  const S = SITE[lang].preview;
  const [k, setK] = useState(0);
  const tilt = useTilt<HTMLDivElement>(3);
  const tab = S.tabs[k];
  const onKey = (e: React.KeyboardEvent) => {
    const n = S.tabs.length, dirn = lang === "ar" ? -1 : 1;
    if (e.key === "ArrowRight") setK((x) => (x + dirn + n) % n);
    if (e.key === "ArrowLeft") setK((x) => (x - dirn + n) % n);
  };
  return (
    <section aria-labelledby="prev-h">
      <SectionHead id="prev-h" title={S.h} lead={S.lead} center />
      <Reveal className="mt-10">
        <div role="tablist" aria-label={S.h} className="mx-auto flex max-w-full flex-wrap justify-center gap-1.5 rounded-[12px] border border-line bg-surface/50 p-1.5 sm:w-fit" onKeyDown={onKey}>
          {S.tabs.map((x, i) => (
            <button key={x.k} role="tab" aria-selected={i === k} aria-controls="prev-panel" tabIndex={i === k ? 0 : -1} onClick={() => setK(i)}
              className={`relative rounded-[8px] px-3.5 py-2 text-sm transition-all duration-300 ${i === k ? "bg-gradient-to-b from-violet/90 to-purple text-white shadow-[0_8px_24px_-10px_rgba(139,92,246,.9)]" : "text-muted hover:bg-raised hover:text-ink"}`}>
              {x.t}
            </button>
          ))}
        </div>
        <div className="relative mx-auto mt-8 max-w-5xl [perspective:1600px]">
          <div aria-hidden className="absolute inset-x-0 -top-10 bottom-0 -z-10 bg-[radial-gradient(60%_60%_at_50%_40%,rgba(109,40,217,.35),transparent_70%)] blur-2xl" />
          <div ref={tilt} className="tilt">
            <div id="prev-panel" role="tabpanel" className="overflow-hidden rounded-[12px] border border-lavender/20 bg-deep shadow-[0_50px_120px_-40px_rgba(0,0,0,.95)]">
              <div className="flex items-center gap-2 border-b border-line bg-[#0D1324] px-4 py-2.5" dir="ltr">
                <span className="h-2.5 w-2.5 rounded-full bg-line" /><span className="h-2.5 w-2.5 rounded-full bg-line" /><span className="h-2.5 w-2.5 rounded-full bg-line" />
                <span className="ms-3 truncate rounded-[4px] bg-navy/80 px-3 py-0.5 font-mono text-[0.7rem] text-muted">manaa · {tab.k}</span>
              </div>
              <div className="relative aspect-[1424/840] bg-navy">
                {S.tabs.map((x, i) => (
                  <img key={x.k} src={`/showcase/${x.k}-${lang}.webp`} alt={i === k ? `${x.t}: ${x.d}` : ""} aria-hidden={i !== k} loading="lazy" decoding="async" width={1424} height={840}
                    className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-700 ease-out ${i === k ? "scale-100 opacity-100" : "scale-[1.02] opacity-0"}`} />
                ))}
              </div>
            </div>
          </div>
          <p key={k} className="tab-in mt-5 text-center text-muted">{tab.d}</p>
        </div>
      </Reveal>
    </section>
  );
}

/* ── 7. Technical credibility ────────────────────────────────────────────────────────────────── */
const ENGINE_ICONS: Record<string, LucideIcon> = { semgrep: ScanLine, gitleaks: KeyRound, osv: Package, sql: Table2, cwe: BookOpen, gemini: Sparkles };

function Gauge({ value, label, gid }: { value: number; label: string; gid: string }) {
  const r = 42, c = 2 * Math.PI * r;
  const ref = useRef<SVGCircleElement | null>(null);
  const [on, setOn] = useState(instant());
  useEffect(() => {
    const el = ref.current; if (!el || on) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.5 });
    io.observe(el); return () => io.disconnect();
  }, [on]);
  return (
    <div className="flex flex-col items-center">
      <div className="relative h-28 w-28 sm:h-32 sm:w-32">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
          <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#A78BFA" /><stop offset="1" stopColor="#22D3EE" /></linearGradient></defs>
          <circle cx="50" cy="50" r={r} fill="none" stroke="#232C47" strokeWidth="6" />
          <circle ref={ref} cx="50" cy="50" r={r} fill="none" stroke={`url(#${gid})`} strokeWidth="6" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={on ? c * (1 - value / 100) : c} style={{ transition: "stroke-dashoffset 1.6s cubic-bezier(.2,.7,.2,1)" }} />
        </svg>
        <span className="absolute inset-0 grid place-items-center text-base font-semibold sm:text-lg" dir="ltr"><CountUp value={value} decimals={1} suffix="%" /></span>
      </div>
      <span className="mt-2 text-sm text-muted">{label}</span>
    </div>
  );
}

function Engines() {
  const { lang } = useI18n();
  const S = SITE[lang].engines;
  const { aiActive, cfg } = useConfig();
  const { data } = useAsync(() => get<Evidence>("/api/evaluation"), []);
  const head = data?.runs.find((r) => r.id === data.headline);
  return (
    <section id="engines" aria-labelledby="eng-h" className="scroll-mt-24">
      <SectionHead id="eng-h" title={S.h} lead={S.lead} />
      <div className="mt-12 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <ul className="grid gap-px overflow-hidden rounded-[12px] border border-line bg-line sm:grid-cols-2">
          {S.items.map((e, i) => {
            const Icon = ENGINE_ICONS[e.k];
            const live = e.k !== "gemini" || aiActive;
            return (
              <Reveal as="li" key={e.k} delay={(i % 2) * 80} className="group bg-deep/95 p-5 transition-colors duration-300 hover:bg-surface">
                <div className="flex items-center gap-3">
                  <Icon size={18} className="text-lavender transition-colors group-hover:text-cyan" aria-hidden />
                  <h3 className="font-semibold" dir="auto">{e.t}</h3>
                  {e.k === "gemini" && <span className={`ms-auto chip ${live ? "border-cyan/40 text-cyan" : "border-line text-muted"}`} dir="ltr">{live ? (cfg.config?.ai_model ?? "active") : (lang === "ar" ? "غير مفعّل" : "inactive")}</span>}
                </div>
                <p className="mt-2 text-sm leading-6 text-muted">{e.d}</p>
              </Reveal>
            );
          })}
        </ul>
        <Reveal delay={120} className="panel-accent flex flex-col rounded-[12px] p-6 sm:p-7">
          <h3 className="text-xl font-semibold">{S.evalH}</h3>
          <p className="mt-2 text-sm leading-6 text-muted">{S.evalLead}</p>
          {head && head.precision !== null && head.recall !== null && head.f1 !== null ? (<>
            <div className="mt-7 grid grid-cols-3 gap-2">
              <Gauge gid="gauge-p" value={head.precision} label={S.precision} />
              <Gauge gid="gauge-r" value={head.recall} label={S.recall} />
              <Gauge gid="gauge-f" value={head.f1} label={S.f1} />
            </div>
            <p className="mt-6 text-center text-xs text-muted">
              {S.evalMeta.replace("{files}", String(head.fixture_files)).replace("{pos}", String(head.labelled_positives)).replace("{rules}", String(head.rules_evaluated ?? "")).replace("{ruleset}", head.ruleset)}
            </p>
          </>) : <div className="mt-7 h-40 animate-pulse rounded-[8px] bg-raised/60" aria-hidden />}
          <p className="mt-6 flex gap-2.5 rounded-[8px] border border-sev-medium/30 bg-sev-medium/5 p-3 text-xs leading-5 text-muted">
            <Info size={15} className="mt-0.5 shrink-0 text-sev-medium" aria-hidden />{S.evalNote}
          </p>
          <Link to="/methodology" className="link mt-5 inline-flex items-center gap-2 text-sm"><BookOpen size={15} aria-hidden />{S.evalLink}</Link>
        </Reveal>
      </div>
    </section>
  );
}

/* ── 8. Controlled demo notice (keeps the scope and assistant-mode statements the tests rely on) ─ */
function Notice() {
  const { t, lang } = useI18n();
  const S = SITE[lang].notice;
  const { cfg: cs, uploadsEnabled, aiActive } = useConfig();
  const cfg = cs.config;
  return (
    <section aria-labelledby="notice-h">
      <Reveal className="relative overflow-hidden rounded-[16px] border border-cyan/25 bg-gradient-to-br from-cyan/[0.06] via-surface/70 to-purple/[0.12] p-6 sm:p-10">
        <div aria-hidden className="dot-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,#000,transparent)]" />
        <div className="relative grid gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <span className="grid h-12 w-12 place-items-center rounded-[10px] border border-cyan/40 bg-cyan/10 text-cyan"><ShieldCheck size={22} aria-hidden /></span>
            <h2 id="notice-h" className="mt-5 text-[1.6rem] font-semibold leading-tight sm:text-[2rem] [html[lang=ar]_&]:leading-[1.45]">{S.h}</h2>
            <p className="mt-3 leading-7 text-muted">{S.lead}</p>
            <ul className="mt-6 space-y-3 text-sm">
              {S.points.slice(1).map((p) => <li key={p} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-cyan" aria-hidden /><span className="leading-6">{p}</span></li>)}
            </ul>
          </div>
          {cs.state !== "loading" ? (
            <div className="grid content-start gap-3 text-sm" data-testid="scope-note">
              <div className="flex items-start gap-3 rounded-[10px] border border-cyan/30 bg-navy/60 p-4">
                <Info size={18} className="mt-0.5 shrink-0 text-cyan" aria-hidden />
                <div>
                  <p className="font-medium">{uploadsEnabled ? t("landing.scopeNote.upOn") : t("landing.scopeNote.h")}</p>
                  {!uploadsEnabled && <p className="mt-1 leading-6 text-muted">{t("landing.scopeNote.d")}</p>}
                  {cs.state === "unavailable" && <p className="mt-1 text-muted">{t("config.unavailable")}</p>}
                </div>
              </div>
              <div className={`flex items-start gap-3 rounded-[10px] border p-4 ${aiActive ? "border-violet/40 bg-violet/10" : "border-line bg-navy/60"}`} data-testid="ai-mode">
                <Sparkles size={18} className={`mt-0.5 shrink-0 ${aiActive ? "text-lavender" : "text-muted"}`} aria-hidden />
                <p className="leading-6 text-muted">{aiActive ? t("landing.ai.on", { model: cfg?.ai_model ?? "Gemini" }) : t("landing.ai.rule")}</p>
              </div>
              <div className="flex items-start gap-3 rounded-[10px] border border-sev-medium/30 bg-navy/60 p-4">
                <Info size={18} className="mt-0.5 shrink-0 text-sev-medium" aria-hidden />
                <p className="leading-6 text-muted">{t("landing.honest")}</p>
              </div>
            </div>
          ) : <div className="h-48 animate-pulse rounded-[10px] bg-raised/50" aria-hidden />}
        </div>
      </Reveal>
    </section>
  );
}

/* What is covered today: the supported rules exactly as the API reports them */
function Scope() {
  const { t, lang } = useI18n();
  const { cfg } = useConfig();
  const caps = [
    ...(cfg.config?.supported_rules ?? []).map((r) => ({ id: r.id, title: r.title[lang] })),
    { id: "secrets", title: lang === "ar" ? "أسرار وبيانات اعتماد مكشوفة" : "Exposed secrets and credentials" },
    { id: "osv", title: lang === "ar" ? "مكتبات npm ذات ثغرات معروفة (OSV)" : "npm packages with known advisories (OSV)" },
  ];
  return (
    <section aria-labelledby="scope-h" className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <SectionHead id="scope-h" title={t("landing.scope")} lead={t("landing.scope.lead")} />
        <Reveal><p className="mt-5 text-sm leading-6 text-muted">{t("landing.scope.langs")}</p></Reveal>
      </div>
      <ul className="grid content-start gap-2 sm:grid-cols-2">
        {caps.map((r, i) => (
          <Reveal as="li" key={r.id} delay={(i % 6) * 40} className="group flex items-center gap-3 rounded-[8px] border border-line bg-surface/50 px-3.5 py-3 text-sm transition-colors duration-300 hover:border-lavender/40 hover:bg-surface">
            <span aria-hidden className="relative grid h-6 w-6 shrink-0 place-items-center">
              <span className="absolute h-6 w-6 rounded-full border border-cyan/30 transition-transform duration-500 group-hover:scale-110" />
              <span className="h-2 w-2 rounded-full bg-cyan" />
            </span>
            <span>{r.title}</span>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

/* About + team */
function About() {
  const { lang } = useI18n();
  const S = SITE[lang].about;
  return (
    <section id="about" aria-labelledby="about-h" className="scroll-mt-24">
      <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <SectionHead id="about-h" title={S.h} lead={S.lead} />
        <Reveal>
          <h3 className="text-sm font-medium text-lavender">{S.teamH}</h3>
          <ul className="mt-4 grid gap-3">
            {S.team.map((m) => (
              <li key={m.n} className="lift flex items-center gap-4 rounded-[10px] border border-line bg-surface/50 p-4">
                <span aria-hidden className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet via-purple to-cyan/70 p-px">
                  <span className="grid h-full w-full place-items-center rounded-full bg-deep text-sm font-semibold text-lavender">{m.i}</span>
                </span>
                <span className="text-[1.05rem] font-medium">{m.n}</span>
                <a href={m.li} target="_blank" rel="noopener noreferrer" aria-label={S.linkedin.replace("{name}", m.n)} title="LinkedIn"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-[6px] border border-line bg-navy/60 text-lavender transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan/50 hover:text-cyan hover:shadow-[0_0_18px_-4px_rgba(34,211,238,.7)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavender">
                  {/* LinkedIn mark, path from Simple Icons (CC0) */}
                  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden focusable="false"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" /></svg>
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

/* ── 9. Closing call to action ───────────────────────────────────────────────────────────────── */
function FinalCta({ start, busy }: ReturnType<typeof useStartDemo>) {
  const { lang } = useI18n();
  const S = SITE[lang].cta;
  const light = useSpotlight<HTMLDivElement>();
  return (
    <section aria-labelledby="cta-h">
      <Reveal>
        <div ref={light} className="spot-host relative isolate overflow-hidden rounded-[20px] border border-violet/30 bg-gradient-to-b from-purple/25 via-deep to-navy px-6 py-16 text-center sm:px-12 sm:py-20">
          <NeuralField density={0.7} className="opacity-60 [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]" />
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(600px_circle_at_var(--mx,50%)_var(--my,0%),rgba(139,92,246,.25),transparent_60%)]" />
          <h2 id="cta-h" className="relative mx-auto max-w-2xl text-[1.9rem] font-semibold leading-tight sm:text-[2.6rem] [html[lang=ar]_&]:leading-[1.45]"><span className="text-sheen">{S.h}</span></h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg leading-8 text-muted">{S.lead}</p>
          <div className="relative mt-9 flex flex-wrap justify-center gap-3">
            <button className="btn-primary px-6 py-3 text-base shadow-[0_18px_50px_-18px_rgba(139,92,246,.9)]" onClick={() => start()} disabled={busy}>
              {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Play size={18} aria-hidden />}{S.run}
            </button>
            <Link to="/start" className="btn-quiet px-5 py-3 text-base"><ScanLine size={18} aria-hidden />{S.browse}</Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default function Landing() {
  const demo = useStartDemo();
  useEffect(() => { prefetchWhenIdle(); }, []);
  return (
    <>
      <Hero {...demo} />
      <div className="mx-auto flex max-w-7xl flex-col gap-32 px-5 pb-10 pt-16 sm:px-8 lg:gap-40">
        <Does />
        <Capabilities />
        <HowItWorks />
        <Why />
        <Preview />
        <Engines />
        <Scope />
        <Notice />
        <About />
        <FinalCta {...demo} />
      </div>
    </>
  );
}
