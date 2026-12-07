import { BrainCircuit, Info, Loader2, Play, ScanLine, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogoMark } from "../components/Logo";
import { CodeWindow, DiffView, EvidenceLines } from "../components/ui";
import { HeroVisual } from "../components/HeroVisual";
import { post } from "../lib/api";
import { prefetchResults } from "../lib/chunks";
import { useI18n } from "../lib/i18n";
import { useConfig } from "../components/ConfigContext";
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

export default function Landing() {
  const { t, lang } = useI18n();
  const { start, busy, err } = useStartDemo();
  const { cfg: cs, uploadsEnabled, aiActive } = useConfig();
  const cfg = cs.config;
  const [showFix, setShowFix] = useState(false);
  useEffect(() => { const id = setTimeout(() => setShowFix(true), 1600); return () => clearTimeout(id); }, []);

  const steps = [
    { t: t("landing.step1.t"), d: t("landing.step1.d") },
    { t: t("landing.step2.t"), d: t("landing.step2.d") },
    { t: t("landing.step3.t"), d: t("landing.step3.d") },
  ];

  const stepIcons = [<ScanLine key="s" size={22} aria-hidden />, <BrainCircuit key="b" size={22} aria-hidden />, <ShieldCheck key="c" size={22} aria-hidden />];
  const capabilities = [
    ...(cfg?.supported_rules ?? []).map((r) => ({ id: r.id, title: r.title[lang] })),
    { id: "secrets", title: lang === "ar" ? "أسرار وبيانات اعتماد مكشوفة" : "Exposed secrets and credentials" },
    { id: "osv", title: lang === "ar" ? "مكتبات npm ذات ثغرات معروفة (OSV)" : "npm packages with known advisories (OSV)" },
  ];

  return (
    <div className="flex flex-col gap-28">
      <section className="relative grid grid-cols-1 items-center gap-12 pt-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-16">
        <div className="min-w-0">
          <div className="mb-8 inline-flex items-center gap-3 rounded-[6px] border border-line bg-surface/70 py-2 pe-4 ps-2.5">
            <LogoMark size={30} />
            <span className="text-sm text-lavender" lang={lang === "ar" ? "en" : "ar"} dir={lang === "ar" ? "ltr" : "rtl"}>{lang === "ar" ? "Build with AI. Launch with Confidence." : "ابنِ بالذكاء، وأطلق بثقة."}</span>
          </div>
          <h1 className={lang === "ar"
            ? "max-w-[21ch] text-[1.9rem] font-bold leading-[1.5] sm:text-[2.4rem]"
            : "max-w-[19ch] text-[2.1rem] font-bold leading-[1.08] tracking-[-0.025em] sm:text-[3.15rem]"}>
            <span className="bg-gradient-to-br from-white via-ink to-lavender bg-clip-text text-transparent">{t("landing.h1")}</span>
          </h1>
          <p className="mt-6 max-w-[58ch] text-lg leading-8 text-muted">{t("landing.lead")}</p>
          <div className="mt-10 flex min-h-[3.25rem] flex-wrap gap-3">
            {cs.state === "loading" ? (
              <div role="status" aria-label={t("config.loading")} className="flex gap-3">
                <span className="h-[3.25rem] w-52 animate-pulse rounded-[6px] bg-raised" /><span className="h-[3.25rem] w-44 animate-pulse rounded-[6px] bg-raised" />
              </div>
            ) : uploadsEnabled ? (<>
              <Link to="/start" className="btn-primary px-5 py-3 text-base"><ScanLine size={18} aria-hidden />{t("landing.cta.scan")}</Link>
              <button className="btn-quiet px-5 py-3 text-base" onClick={() => start()} disabled={busy} data-testid="landing-demo">
                {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Play size={18} aria-hidden />}{t("landing.cta.demo")}
              </button>
            </>) : (<>
              <button className="btn-primary px-5 py-3 text-base" onClick={() => start()} disabled={busy} data-testid="landing-demo">
                {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Play size={18} aria-hidden />}{t("landing.cta.demoPrimary")}
              </button>
              <Link to="/start" className="btn-quiet px-5 py-3 text-base"><ScanLine size={18} aria-hidden />{t("landing.cta.chooseDemo")}</Link>
            </>)}
          </div>
          <p className="mt-3 text-sm text-muted">{t("landing.demoNote2")}</p>
          {err && <p role="alert" className="mt-3 text-sm text-sev-critical">{err}</p>}
          {cs.state !== "loading" && (
            <div className="mt-8 grid max-w-[62ch] gap-3 text-sm" data-testid="scope-note">
              <div className="flex items-start gap-3 rounded-[6px] border border-cyan/30 bg-cyan-soft p-3.5">
                <Info size={18} className="mt-0.5 shrink-0 text-cyan" aria-hidden />
                <div>
                  <p className="font-medium">{uploadsEnabled ? t("landing.scopeNote.upOn") : t("landing.scopeNote.h")}</p>
                  {!uploadsEnabled && <p className="mt-1 leading-6 text-muted">{t("landing.scopeNote.d")}</p>}
                  {cs.state === "unavailable" && <p className="mt-1 text-muted">{t("config.unavailable")}</p>}
                </div>
              </div>
              <div className={`flex items-start gap-3 rounded-[6px] border p-3.5 ${aiActive ? "border-violet/40 bg-violet-soft" : "border-line"}`} data-testid="ai-mode">
                <Sparkles size={18} className={`mt-0.5 shrink-0 ${aiActive ? "text-lavender" : "text-muted"}`} aria-hidden />
                <p className="leading-6 text-muted">{aiActive ? t("landing.ai.on", { model: cfg?.ai_model ?? "Gemini" }) : t("landing.ai.rule")}</p>
              </div>
            </div>
          )}
        </div>

        {/* Centerpiece: shield + neural network, with a real code finding and its reviewed fix in front */}
        <figure className="relative mx-auto w-full max-w-[580px] min-w-0">
          <div className="absolute inset-x-0 top-0"><HeroVisual /></div>
          <div className="relative mt-[64%]">
            <CodeWindow file="src/server/utils/hash.js" scanning
              badge={<span className="chip border-sev-medium/50 text-sev-medium">CWE-328</span>}>
              <EvidenceLines lines={HERO_LINES} sev="medium" animate />
              <div className={`mt-3 transition-opacity duration-500 ${showFix ? "opacity-100" : "opacity-0"}`} aria-hidden={!showFix}>
                <DiffView diff={HERO_DIFF} />
              </div>
            </CodeWindow>
            <figcaption className="mt-3 text-sm text-muted">{t("landing.hero.caption")}</figcaption>
          </div>
        </figure>
      </section>

      {/* How it works: a three-stage pipeline joined by a circuit trace */}
      <section aria-labelledby="how">
        <div className="flex items-center gap-4">
          <h2 id="how" className="text-2xl font-semibold">{t("landing.how")}</h2>
          <span className="trace flex-1" aria-hidden />
        </div>
        <ol className="relative mt-10 grid gap-5 md:grid-cols-3">
          <span aria-hidden className="absolute inset-x-[16%] top-[38px] hidden h-px bg-gradient-to-r from-violet/60 via-lavender/40 to-cyan/60 md:block" />
          {steps.map((s, i) => (
            <li key={i} className="panel relative p-6">
              <div className="flex items-center gap-3">
                <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-[6px] border border-violet/50 bg-navy text-lavender shadow-[0_0_24px_-8px_rgba(139,92,246,.8)]">
                  {stepIcons[i]}
                </span>
                <span className="font-mono text-xs text-cyan" aria-hidden>0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold">{s.t}</h3>
              <p className="mt-2 leading-7 text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* What is covered today */}
      <section aria-labelledby="scope" className="grid gap-10 lg:grid-cols-[1fr_1.5fr]">
        <div>
          <h2 id="scope" className="text-2xl font-semibold">{t("landing.scope")}</h2>
          <p className="mt-3 leading-7 text-muted">{t("landing.scope.lead")}</p>
          <p className="mt-4 text-sm leading-6 text-muted">{t("landing.scope.langs")}</p>
          <p className="mt-6 flex gap-3 rounded-[6px] border border-sev-medium/35 bg-sev-medium/5 p-3.5 text-sm leading-6">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-sev-medium" aria-hidden />{t("landing.honest")}
          </p>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {capabilities.map((r) => (
            <li key={r.id} className="flex items-center gap-3 rounded-[6px] border border-line bg-surface/60 px-3.5 py-3 text-sm">
              <span aria-hidden className="relative grid h-6 w-6 shrink-0 place-items-center">
                <span className="absolute h-6 w-6 rounded-full border border-cyan/30" />
                <span className="h-2 w-2 rounded-full bg-cyan" />
              </span>
              <span>{r.title}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
