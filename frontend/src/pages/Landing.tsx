import { Bot, Info, Loader2, Play, ScanLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogoMark } from "../components/Logo";
import { DiffView, EvidenceLines } from "../components/ui";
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

  return (
    <div className="flex flex-col gap-24">
      <section className="grid grid-cols-1 items-center gap-12 pt-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <div className="mb-8 flex items-center gap-3 text-muted">
            <LogoMark size={40} />
            <span className="text-lg" lang={lang === "ar" ? "en" : "ar"} dir={lang === "ar" ? "ltr" : "rtl"}>{lang === "ar" ? "Build with AI. Launch with Confidence." : "ابنِ بالذكاء، وأطلق بثقة."}</span>
          </div>
          <h1 className={lang === "ar" ? "max-w-[22ch] text-[1.85rem] font-semibold leading-[1.5] sm:text-[2.35rem]" : "max-w-[20ch] text-3xl font-semibold leading-tight tracking-tight sm:text-4xl"}>{t("landing.h1")}</h1>
          <p className="mt-6 max-w-[60ch] text-lg text-muted">{t("landing.lead")}</p>
          <div className="mt-9 flex min-h-[3.25rem] flex-wrap gap-3">
            {cs.state === "loading" ? (
              <div role="status" aria-label={t("config.loading")} className="flex gap-3">
                <span className="h-[3.25rem] w-52 animate-pulse rounded-md bg-raised" /><span className="h-[3.25rem] w-44 animate-pulse rounded-md bg-raised" />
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
            <div className="mt-6 flex max-w-[62ch] flex-col gap-3 text-sm" data-testid="scope-note">
              <div className="flex items-start gap-3 rounded-md border border-teal/40 bg-teal/5 p-3">
                <Info size={18} className="mt-0.5 shrink-0 text-teal" aria-hidden />
                <div>
                  <p className="font-medium">{uploadsEnabled ? t("landing.scopeNote.upOn") : t("landing.scopeNote.h")}</p>
                  {!uploadsEnabled && <p className="mt-1 text-muted">{t("landing.scopeNote.d")}</p>}
                  {cs.state === "unavailable" && <p className="mt-1 text-muted">{t("config.unavailable")}</p>}
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-md border border-line p-3" data-testid="ai-mode">
                <Bot size={18} className={`mt-0.5 shrink-0 ${aiActive ? "text-emerald" : "text-muted"}`} aria-hidden />
                <p className="text-muted">{aiActive ? t("landing.ai.on", { model: cfg?.ai_model ?? "Claude" }) : t("landing.ai.rule")}</p>
              </div>
            </div>
          )}
        </div>
        <figure className="panel min-w-0 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3 text-sm">
            <span className="font-mono text-muted" dir="ltr">src/server/utils/hash.js</span>
            <span className="rounded-full border border-sev-medium/50 px-2 py-0.5 text-xs text-sev-medium">CWE-328</span>
          </div>
          <EvidenceLines lines={HERO_LINES} sev="medium" animate />
          <div className={`mt-3 transition-opacity duration-500 ${showFix ? "opacity-100" : "opacity-0"}`} aria-hidden={!showFix}>
            <DiffView diff={HERO_DIFF} />
          </div>
          <figcaption className="mt-3 text-sm text-muted">{t("landing.hero.caption")}</figcaption>
        </figure>
      </section>

      <section aria-labelledby="how">
        <h2 id="how" className="text-xl font-semibold">{t("landing.how")}</h2>
        <ol className="mt-8 grid gap-10 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={i} className="border-s-2 border-line ps-5">
              <span className="font-mono text-sm text-emerald" aria-hidden>{i + 1}</span>
              <h3 className="mt-2 text-lg font-semibold">{s.t}</h3>
              <p className="mt-2 text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="scope" className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 id="scope" className="text-xl font-semibold">{t("landing.scope")}</h2>
          <p className="mt-3 text-muted">{t("landing.scope.lead")}</p>
          <p className="mt-4 text-sm text-muted">{t("landing.scope.langs")}</p>
          <p className="mt-6 border-s-2 border-sev-medium ps-4 text-sm">{t("landing.honest")}</p>
        </div>
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {(cfg?.supported_rules ?? []).map((r) => (
            <li key={r.id} className="flex items-start gap-3 border-b border-line py-3 text-sm">
              <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
              <span>{r.title[lang]}</span>
            </li>
          ))}
          <li className="flex items-start gap-3 border-b border-line py-3 text-sm"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />{lang === "ar" ? "أسرار واعتمادات مكشوفة" : "Exposed secrets and credentials"}</li>
          <li className="flex items-start gap-3 border-b border-line py-3 text-sm"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />{lang === "ar" ? "مكتبات npm ذات ثغرات معروفة (OSV)" : "npm packages with known advisories (OSV)"}</li>
        </ul>
      </section>
    </div>
  );
}
