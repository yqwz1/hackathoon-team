import { Loader2, Play, ScanLine } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogoMark } from "../components/Logo";
import { DiffView, EvidenceLines } from "../components/ui";
import { get, post } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { PublicConfig, ScanSummary } from "../lib/types";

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
  const start = async (demo = "nakhla-market") => {
    setBusy(true); setErr(null);
    try {
      const s = await post<ScanSummary>(`/api/scans/demo/${demo}`);
      nav(`/scan/${s.id}/progress`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  return { start, busy, err };
}

export default function Landing() {
  const { t, lang } = useI18n();
  const { start, busy, err } = useStartDemo();
  const [cfg, setCfg] = useState<PublicConfig | null>(null);
  const [showFix, setShowFix] = useState(false);
  useEffect(() => { get<PublicConfig>("/api/config").then(setCfg).catch(() => setCfg(null)); }, []);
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
            <span className="text-lg" lang={lang === "ar" ? "en" : "ar"}>{lang === "ar" ? "Build with AI. Launch with Confidence." : "ابنِ بالذكاء، وأطلق بثقة."}</span>
          </div>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{t("landing.h1")}</h1>
          <p className="mt-6 max-w-[60ch] text-lg text-muted">{t("landing.lead")}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/start" className="btn-primary px-5 py-3 text-base"><ScanLine size={18} aria-hidden />{t("landing.cta.scan")}</Link>
            <button className="btn-quiet px-5 py-3 text-base" onClick={() => start()} disabled={busy}>
              {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Play size={18} aria-hidden />}{t("landing.cta.demo")}
            </button>
          </div>
          <p className="mt-3 text-sm text-muted">{t("landing.demoNote")}</p>
          {err && <p role="alert" className="mt-3 text-sm text-sev-critical">{err}</p>}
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
