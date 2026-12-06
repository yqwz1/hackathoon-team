import { Bot, Loader2, Send, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useScan } from "../components/ScanContext";
import { PageHead } from "../components/ui";
import { useConfig } from "../components/ConfigContext";
import { post } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { AssistantAnswer } from "../lib/types";

type Msg = { role: "user"; text: string } | { role: "bot"; a: AssistantAnswer } | { role: "err"; text: string };

/** Renders the small markdown subset the assistant uses (bold, inline code, numbered lines) as safe React text — never as HTML. */
function Rich({ text, scanId, known }: { text: string; scanId: string; known: Set<string> }) {
  const ref = (id: string, key: number) => known.has(id)
    ? <Link key={key} className="link font-mono" to={`/scan/${scanId}/findings/${id}`}>{id}</Link>
    : <span key={key} className="font-mono">{id}</span>;   // never link an ID that does not exist in this scan
  return (
    <div className="space-y-2 leading-7">
      {text.split(/\n+/).map((line, i) => (
        <p key={i}>{line.split(/(\*\*[^*]+\*\*|`[^`]+`|\bF-\d{3}\b)/g).map((part, j) => {
          if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={j}>{part.slice(2, -2).split(/(\bF-\d{3}\b)/).map((p, k) => /^F-\d{3}$/.test(p) ? ref(p, k) : p)}</strong>;
          if (/^`[^`]+`$/.test(part)) return <code key={j} className="rounded bg-navy px-1 font-mono text-[0.85em]" dir="ltr">{part.slice(1, -1)}</code>;
          if (/^F-\d{3}$/.test(part)) return ref(part, j);
          return part;
        })}</p>
      ))}
    </div>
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
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [msgs]);

  const ask = async (question: string) => {
    if (!question.trim() || busy) return;
    setMsgs((m) => [...m, { role: "user", text: question }]); setQ(""); setBusy(true);
    try {
      const a = await post<AssistantAnswer>(`/api/scans/${scan.id}/assistant`, { question, lang, audience: aud, share_snippets: share });
      setMsgs((m) => [...m, { role: "bot", a }]);
    } catch (e) { setMsgs((m) => [...m, { role: "err", text: (e as Error).message }]); }
    finally { setBusy(false); setShare(false); }
  };
  const aiOn = aiActive;
  const known = new Set((scan.findings ?? []).map((f) => f.id));

  return (
    <div className="flex flex-col">
      <PageHead title={t("ai.h")} lead={t("ai.lead")} />
      {cfg.state !== "loading" && (
        <p className="mb-5 flex items-start gap-2 rounded-md border border-line bg-surface p-3 text-sm text-muted" data-testid="assistant-mode">
          <Bot size={16} className={`mt-0.5 shrink-0 ${aiOn ? "text-emerald" : ""}`} aria-hidden />
          {aiOn ? t("ai.banner.ai", { model: cfg.config?.ai_model ?? "Claude" }) : t("ai.banner.rule")}
        </p>)}
      <div className="panel flex min-h-[420px] flex-col">
        <div className="flex-1 space-y-6 p-5" aria-live="polite">
          {msgs.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {[t("ai.suggest1"), t("ai.suggest2"), t("ai.suggest3")].map((s) => (
                <button key={s} className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:border-teal hover:text-ink" onClick={() => ask(s)}>{s}</button>
              ))}
            </div>
          )}
          {msgs.map((m, i) => m.role === "user" ? (
            <div key={i} className="flex gap-3"><User size={18} className="mt-1 shrink-0 text-muted" aria-hidden /><p className="font-medium">{m.text}</p></div>
          ) : m.role === "err" ? (
            <p key={i} role="alert" className="text-sm text-sev-critical">{m.text}</p>
          ) : (
            <div key={i} className="flex gap-3">
              <Bot size={18} className="mt-1 shrink-0 text-emerald" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className={`mb-2 inline-block rounded-full border px-2 py-0.5 text-xs ${m.a.mode === "ai" ? "border-emerald/50 text-emerald" : "border-line text-muted"}`} data-testid="answer-mode">
                  {m.a.mode === "ai" ? t("ai.mode.ai", { model: m.a.model ?? "Claude" }) : m.a.mode === "validation" ? t("ai.mode.validation") : t("ai.mode.rule")}
                </p>
                {m.a.unknown_notice && (
                  <div role="note" className="mb-3 rounded-md border border-sev-medium/40 bg-sev-medium/5 p-3 text-sm" data-testid="unknown-notice">
                    <div className="font-semibold text-sev-medium">{t("ai.unknownTitle")}</div><Rich text={m.a.unknown_notice} scanId={scan.id} known={known} />
                  </div>)}
                {m.a.mode !== "validation" && <Rich text={m.a.answer} scanId={scan.id} known={known} />}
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
              <input className="field w-full" value={q} maxLength={2000} onChange={(e) => setQ(e.target.value)} placeholder={t("ai.placeholder")} /></label>
            <button className="btn-primary" disabled={busy || !q.trim()}><Send size={16} className="rtl:-scale-x-100" aria-hidden />{t("ai.send")}</button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
            <div role="group" className="flex rounded-md border border-line p-0.5">
              {(["simple", "technical"] as const).map((a) => (
                <button type="button" key={a} aria-pressed={aud === a} onClick={() => setAud(a)} className={`rounded px-3 py-1 ${aud === a ? "bg-raised text-ink" : ""}`}>{t(`ai.audience.${a}`)}</button>
              ))}
            </div>
            {aiOn && <label className="flex items-start gap-2"><input type="checkbox" className="mt-1 accent-emerald" checked={share} onChange={(e) => setShare(e.target.checked)} />{t("ai.consent")}</label>}
          </div>
        </form>
      </div>
    </div>
  );
}
