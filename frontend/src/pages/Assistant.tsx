import { Bot, Loader2, Send, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useScan } from "../components/ScanContext";
import { PageHead } from "../components/ui";
import { useAsync } from "../components/useAsync";
import { get, post } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { AssistantAnswer, PublicConfig } from "../lib/types";

type Msg = { role: "user"; text: string } | { role: "bot"; a: AssistantAnswer } | { role: "err"; text: string };

/** Renders the small markdown subset the assistant uses (bold, inline code, numbered lines) as safe React text — never as HTML. */
function Rich({ text, scanId }: { text: string; scanId: string }) {
  return (
    <div className="space-y-2 leading-7">
      {text.split(/\n+/).map((line, i) => (
        <p key={i}>{line.split(/(\*\*[^*]+\*\*|`[^`]+`|\bF-\d{3}\b)/g).map((part, j) => {
          if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={j}>{part.slice(2, -2).split(/(\bF-\d{3}\b)/).map((p, k) => /^F-\d{3}$/.test(p) ? <Link key={k} className="link font-mono" to={`/scan/${scanId}/findings/${p}`}>{p}</Link> : p)}</strong>;
          if (/^`[^`]+`$/.test(part)) return <code key={j} className="rounded bg-navy px-1 font-mono text-[0.85em]" dir="ltr">{part.slice(1, -1)}</code>;
          if (/^F-\d{3}$/.test(part)) return <Link key={j} className="link font-mono" to={`/scan/${scanId}/findings/${part}`}>{part}</Link>;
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
  const cfg = useAsync(() => get<PublicConfig>("/api/config"), []);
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
  const aiOn = cfg.data?.ai_available;

  return (
    <div className="flex flex-col">
      <PageHead title={t("ai.h")} lead={t("ai.lead")} />
      {cfg.data && !aiOn && <p className="mb-5 rounded-md border border-line bg-surface p-3 text-sm text-muted">{t("ai.unavailable")}</p>}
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
                <p className={`mb-2 inline-block rounded-full border px-2 py-0.5 text-xs ${m.a.mode === "ai" ? "border-emerald/50 text-emerald" : "border-line text-muted"}`}>
                  {m.a.mode === "ai" ? t("ai.mode.ai", { model: m.a.model ?? "Claude" }) : t("ai.mode.rule")}
                </p>
                <Rich text={m.a.answer} scanId={scan.id} />
                <p className="mt-3 text-xs text-muted">{t("ai.limits")}: {m.a.limitations}{m.a.fallback_reason ? ` (${m.a.fallback_reason})` : ""}</p>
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
