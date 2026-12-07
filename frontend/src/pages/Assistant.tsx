import { BookOpen, Bot, CloudOff, Loader2, Send, Sparkles, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useScan } from "../components/ScanContext";
import { PageHead } from "../components/ui";
import { useConfig } from "../components/ConfigContext";
import { post } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { AssistantAnswer, Finding } from "../lib/types";

type Msg = { role: "user"; text: string } | { role: "bot"; a: AssistantAnswer } | { role: "err"; text: string };

/** Renders the small markdown subset the assistant uses (bold, inline code, numbered and bulleted lines) as safe React text, never as HTML. */
function Rich({ text, scanId, known }: { text: string; scanId: string; known: Set<string> }) {
  const ref = (id: string, key: number) => known.has(id)
    ? <Link key={key} className="link font-mono" to={`/scan/${scanId}/findings/${id}`}>{id}</Link>
    : <span key={key} className="font-mono">{id}</span>;   // never link an ID that does not exist in this scan
  return (
    <div className="space-y-2 leading-7">
      {text.split(/\n+/).map((line, i) => {
        // "- item" / "• item" lines are list items: render a real bullet, never a literal hyphen.
        const item = /^\s*[-•]\s+/.test(line);
        if (item) line = line.replace(/^\s*[-•]\s+/, "");
        return (
        <p key={i} className={item ? "relative ps-5 before:absolute before:start-1 before:content-['•'] before:text-muted" : undefined}>{line.split(/(\*\*[^*]+\*\*|`[^`]+`|\bF-\d{3}\b)/g).map((part, j) => {
          if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={j}>{part.slice(2, -2).split(/(\bF-\d{3}\b)/).map((p, k) => /^F-\d{3}$/.test(p) ? ref(p, k) : p)}</strong>;
          if (/^`[^`]+`$/.test(part)) return <code key={j} className="rounded bg-navy px-1 font-mono text-[0.85em]" dir="ltr">{part.slice(1, -1)}</code>;
          if (/^F-\d{3}$/.test(part)) return ref(part, j);
          return part;
        })}</p>
        );
      })}
    </div>
  );
}

const CONSENT_KEY = "manaa.aiConsent";

function suggestions(findings: Finding[], lang: "en" | "ar"): string[] {
  const ar = lang === "ar";
  const out = [ar ? "بماذا أبدأ الإصلاح، ولماذا؟" : "What should I fix first, and why?"];
  const top = findings[0];
  if (top) out.push(ar ? `اشرح ${top.id} بلغة بسيطة وما أثره على العمل` : `Explain ${top.id} in plain language. What is the business impact?`);
  const ctx = findings.find((f) => f.status === "manual_review_required");
  if (ctx) out.push(ar ? `هل يسمح ${ctx.id} لأي شخص بتغيير البيانات؟ ولماذا يحتاج قرارًا بشريًا؟` : `Does ${ctx.id} let anyone change data? Why does it need a human decision?`);
  const tested = findings.find((f) => f.functional_test === "passed") ?? findings.find((f) => f.functional_test === "not_run");
  if (tested) out.push(ar ? `ماذا يثبت اختبار التحقق الخاص بـ ${tested.id} وما الذي لا يثبته؟` : `What does the verification test for ${tested.id} prove, and what does it not prove?`);
  return out.slice(0, 4);
}

function ModeBadge({ a }: { a: AssistantAnswer }) {
  const { t } = useI18n();
  const live = a.mode === "ai";
  const temp = a.ai_status === "temporarily_unavailable";
  const cls = live ? "border-emerald/60 bg-emerald/10 text-emerald" : temp ? "border-sev-high/60 text-sev-high" : "border-line text-muted";
  const label = live ? t("ai.mode.live", { provider: a.provider ?? "AI", model: a.model ?? "" })
    : a.mode === "validation" ? t("ai.mode.validation") : temp ? t("ai.mode.unavailable") : t("ai.mode.rule");
  return (
    <p className={`mb-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`} data-testid="answer-mode" data-mode={live ? "live" : temp ? "unavailable" : a.mode}>
      {live ? <Sparkles size={13} aria-hidden /> : temp ? <CloudOff size={13} aria-hidden /> : <BookOpen size={13} aria-hidden />}{label}
    </p>
  );
}

export default function Assistant() {
  const { scan } = useScan();
  const { t, lang } = useI18n();
  const [params] = useSearchParams();
  const { cfg, aiActive } = useConfig();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [aud, setAud] = useState<"simple" | "technical">("simple");
  const [share, setShare] = useState(false);
  const [consent, setConsentState] = useState<boolean>(() => { try { return sessionStorage.getItem(CONSENT_KEY) === "yes"; } catch { return false; } });
  const setConsent = (v: boolean) => { setConsentState(v); try { sessionStorage.setItem(CONSENT_KEY, v ? "yes" : "no"); } catch { /* ignore */ } };
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs]);
  const mode = cfg.config?.assistant;
  const demoBlocked = !!mode?.demo_only && scan.source !== "demo";

  const ask = async (question: string) => {
    if (!question.trim() || busy) return;
    setMsgs((m) => [...m, { role: "user", text: question }]); setQ(""); setBusy(true);
    try {
      const a = await post<AssistantAnswer>(`/api/scans/${scan.id}/assistant`,
        { question, lang, audience: aud, share_snippets: share && consent, ai_consent: aiActive && consent && !demoBlocked });
      setMsgs((m) => [...m, { role: "bot", a }]);
    } catch (e) { setMsgs((m) => [...m, { role: "err", text: (e as Error).message }]); }
    finally { setBusy(false); setShare(false); }
  };
  const aiOn = aiActive;
  const known = new Set((scan.findings ?? []).map((f) => f.id));
  const sugg = suggestions(scan.findings ?? [], lang);
  const List = ({ title, items, testid }: { title: string; items?: string[]; testid: string }) => items && items.length > 0 ? (
    <div className="mt-3" data-testid={testid}><h4 className="text-xs font-semibold text-muted">{title}</h4>
      <ul className="mt-1 list-disc space-y-0.5 ps-5 text-sm">{items.map((x, i) => <li key={i}><Rich text={x} scanId={scan.id} known={known} /></li>)}</ul></div>) : null;

  return (
    <div className="flex flex-col">
      <PageHead title={t("ai.h")} lead={t("ai.lead")} />
      {cfg.state !== "loading" && (
        <div className="mb-5 flex flex-col gap-3">
          <p className={`flex items-start gap-2 rounded-md border p-3 text-sm ${aiOn ? "border-emerald/40 bg-emerald/5 text-ink" : "border-line bg-surface text-muted"}`} data-testid="assistant-mode">
            {aiOn ? <Sparkles size={16} className="mt-0.5 shrink-0 text-emerald" aria-hidden /> : <Bot size={16} className="mt-0.5 shrink-0" aria-hidden />}
            {aiOn ? t("ai.banner.ai", { provider: cfg.config?.ai_provider ?? "AI", model: cfg.config?.ai_model ?? "" }) : t("ai.banner.rule")}
          </p>
          {aiOn && !demoBlocked && (
            <div className="rounded-md border border-sev-medium/40 bg-sev-medium/5 p-3 text-sm" data-testid="ai-consent">
              <p className="font-semibold">{t("ai.consent.title")}</p>
              <p className="mt-1 text-muted">{mode?.free_tier ? t("ai.consent.bodyFree", { provider: cfg.config?.ai_provider ?? "" }) : t("ai.consent.body", { provider: cfg.config?.ai_provider ?? "" })}</p>
              <label className="mt-2 flex items-start gap-2"><input type="checkbox" className="mt-1 accent-emerald" checked={consent} onChange={(e) => setConsent(e.target.checked)} data-testid="ai-consent-box" />
                <span>{t("ai.consent.label", { provider: cfg.config?.ai_provider ?? "" })}</span></label>
            </div>)}
          {aiOn && demoBlocked && <p className="rounded-md border border-line p-3 text-sm text-muted">{t("ai.demoOnly")}</p>}
        </div>)}
      <div className="panel flex min-h-[420px] flex-col">
        <div className="flex-1 space-y-6 p-5" aria-live="polite">
          {msgs.length === 0 && (
            <div className="flex flex-wrap gap-2" data-testid="suggestions">
              {sugg.map((s) => (
                <button key={s} className="rounded-full border border-line px-3 py-1.5 text-start text-sm text-muted hover:border-teal hover:text-ink" onClick={() => ask(s)}>{s}</button>
              ))}
            </div>
          )}
          {msgs.map((m, i) => m.role === "user" ? (
            <div key={i} className="flex gap-3"><User size={18} className="mt-1 shrink-0 text-muted" aria-hidden /><p className="font-medium">{m.text}</p></div>
          ) : m.role === "err" ? (
            <p key={i} role="alert" className="text-sm text-sev-critical">{m.text}</p>
          ) : (
            <div key={i} className="flex gap-3">
              <Bot size={18} className={`mt-1 shrink-0 ${m.a.mode === "ai" ? "text-emerald" : "text-muted"}`} aria-hidden />
              <div className="min-w-0 flex-1">
                <ModeBadge a={m.a} />
                {m.a.unknown_notice && (
                  <div role="note" className="mb-3 rounded-md border border-sev-medium/40 bg-sev-medium/5 p-3 text-sm" data-testid="unknown-notice">
                    <div className="font-semibold text-sev-medium">{t("ai.unknownTitle")}</div><Rich text={m.a.unknown_notice} scanId={scan.id} known={known} />
                  </div>)}
                {m.a.ai_status === "temporarily_unavailable" && <p className="mb-2 text-xs text-sev-high">{t("ai.unavailableWhy")}</p>}
                {m.a.mode !== "validation" && <Rich text={m.a.answer} scanId={scan.id} known={known} />}
                {m.a.mode === "ai" && (<>
                  <List title={t("ai.facts")} items={m.a.facts} testid="ai-facts" />
                  <List title={t("ai.risks")} items={m.a.risks} testid="ai-risks" />
                  <List title={t("ai.uncertain")} items={m.a.uncertainties} testid="ai-uncertain" />
                  {m.a.sources && m.a.sources.length > 0 && (
                    <p className="mt-3 text-xs text-muted" data-testid="ai-sources">{t("ai.sources")}: {m.a.sources.map((s, k) => {
                      const url = s.startsWith("CWE-") ? `https://cwe.mitre.org/data/definitions/${s.slice(4)}.html` : s.startsWith("OWASP-") ? "https://owasp.org/Top10/"
                        : /^(GHSA|CVE)-/i.test(s) ? `https://osv.dev/vulnerability/${s}` : null;
                      return <span key={s}>{k > 0 && ", "}{url ? <a className="link" href={url} target="_blank" rel="noreferrer noopener">{s}</a> : <span dir="ltr">{s}</span>}</span>;
                    })}</p>)}
                  {m.a.grounding && <p className="mt-1 text-xs text-muted">{t("ai.grounded", { ids: m.a.grounding.findings.join(", ") })}</p>}
                  <p className="mt-1 text-xs text-muted">{t("ai.noVerify")}</p>
                </>)}
                {m.a.question_redacted && <p className="mt-2 text-xs text-sev-medium">{t("ai.redacted")}</p>}
                {m.a.limitations && <p className="mt-3 text-xs text-muted">{t("ai.limits")}: {m.a.limitations}{m.a.fallback_reason ? ` (${m.a.fallback_reason})` : ""}</p>}
                {m.a.snippets_shared.length > 0 && <p className="mt-1 text-xs text-muted">{t("ai.shared")} {m.a.snippets_shared.join(", ")}</p>}
              </div>
            </div>
          ))}
          {busy && <p className="flex items-center gap-2 text-sm text-muted"><Loader2 size={16} className="animate-spin" aria-hidden />{t("ai.thinking")}</p>}
          <div ref={end} />
        </div>
        <form className="border-t border-line p-4" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
          <div className="flex gap-2">
            <label className="flex-1"><span className="sr-only">{t("ai.placeholder")}</span>
              <input className="field w-full" value={q} maxLength={600} onChange={(e) => setQ(e.target.value)} placeholder={t("ai.placeholder")} /></label>
            <button className="btn-primary" disabled={busy || !q.trim()}><Send size={16} className="rtl:-scale-x-100" aria-hidden />{t("ai.send")}</button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
            <div role="group" className="flex rounded-md border border-line p-0.5">
              {(["simple", "technical"] as const).map((a) => (
                <button type="button" key={a} aria-pressed={aud === a} onClick={() => setAud(a)} className={`rounded px-3 py-1 ${aud === a ? "bg-raised text-ink" : ""}`}>{t(`ai.audience.${a}`)}</button>
              ))}
            </div>
            {aiOn && consent && !demoBlocked && <label className="flex items-start gap-2"><input type="checkbox" className="mt-1 accent-emerald" checked={share} onChange={(e) => setShare(e.target.checked)} />{t("ai.consent")}</label>}
          </div>
        </form>
      </div>
    </div>
  );
}
