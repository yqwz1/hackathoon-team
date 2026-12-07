import { History, RotateCcw, Save, UserCheck } from "lucide-react";
import { useState } from "react";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { REVIEW_STATUSES, type Finding, type Review, type ReviewStatus } from "../lib/types";
import { ReviewTag } from "./ui";

/** Human-in-the-loop decision for one finding. Stored next to the scanner evidence, never replacing it. */
export function ReviewPanel({ scanId, finding, contextRequired, onChange }:
  { scanId: string; finding: Finding; contextRequired?: boolean; onChange: (r: Review | null) => void }) {
  const { t, lang } = useI18n();
  const cur = finding.review ?? null;
  const [status, setStatus] = useState<ReviewStatus | "">(cur?.status ?? "");
  const [note, setNote] = useState(cur?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fmt = (s: string) => new Date(s).toLocaleString(lang === "ar" ? "ar-SA" : "en-GB", { dateStyle: "medium", timeStyle: "short" });
  const tooShort = note.trim().replace(/\s+/g, " ").length < 10;

  const save = async () => {
    if (!status) return;
    if (tooShort) { setMsg({ ok: false, text: t("rv.noteShort") }); return; }
    setBusy(true); setMsg(null);
    try {
      const r = await api<{ review: Review }>(`/api/scans/${scanId}/findings/${finding.id}/review`,
        { method: "PUT", body: JSON.stringify({ status, note }) });
      onChange(r.review); setMsg({ ok: true, text: t("rv.saved") });
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  };
  const reset = async () => {
    setBusy(true); setMsg(null);
    try {
      await api(`/api/scans/${scanId}/findings/${finding.id}/review`, { method: "DELETE" });
      onChange(null); setStatus(""); setNote(""); setMsg({ ok: true, text: t("rv.resetDone") });
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  };

  return (
    <section aria-labelledby="rv-h" className="panel p-6" data-testid="review-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="rv-h" className="h-sec flex items-center gap-2"><UserCheck size={18} className="text-cyan" aria-hidden />{t("rv.h")}</h2>
        <ReviewTag review={cur} />
      </div>
      <p className="mt-2 text-sm text-muted">{t("rv.lead")}</p>
      {contextRequired && !cur && <p className="mt-3 rounded-[6px] border border-sev-medium/40 bg-sev-medium/5 p-3 text-sm">{t("rv.contextHint")}</p>}
      {cur && (
        <div className="mt-4 rounded-[6px] border border-dashed border-line p-3 text-sm">
          <p className="text-xs text-muted">{t("rv.by")} · {t("rv.recorded", { t: fmt(cur.at) })}{cur.updated_at !== cur.at ? ` · ${t("rv.updated", { t: fmt(cur.updated_at) })}` : ""}</p>
          <p className="mt-1">{cur.note}</p>
          <p className="mt-1 text-xs text-muted">{t("rv.notVerification")}</p>
        </div>
      )}
      <form className="mt-4 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">{t("rv.status")}</span>
          <select className="field" value={status} onChange={(e) => setStatus(e.target.value as ReviewStatus)} required data-testid="review-status">
            <option value="" disabled>{t("rv.pending_review")}</option>
            {REVIEW_STATUSES.map((s) => <option key={s} value={s}>{t(`rv.${s}` as never)}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">{t("rv.note")}</span>
          <textarea className="field min-h-[5.5rem]" value={note} maxLength={1000} required onChange={(e) => setNote(e.target.value)}
            placeholder={t("rv.notePh")} aria-invalid={!!status && tooShort} data-testid="review-note" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" disabled={busy || !status} data-testid="review-save"><Save size={16} aria-hidden />{cur ? t("rv.update") : t("rv.save")}</button>
          {cur && <button type="button" className="btn-quiet" disabled={busy} onClick={reset} data-testid="review-reset"><RotateCcw size={16} aria-hidden />{t("rv.reset")}</button>}
        </div>
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-success" : "text-sev-critical"}`}>{msg.text}</p>}
      </form>
      {cur && cur.history.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="flex cursor-pointer items-center gap-2 text-muted"><History size={14} aria-hidden />{t("rv.history")}</summary>
          <ul className="mt-2 space-y-2">{[...cur.history].reverse().map((h, i) => (
            <li key={i} className="border-s-2 border-line ps-3"><span className="font-medium">{t(`rv.${h.status}` as never)}</span>
              <span className="text-xs text-muted"> · {fmt(h.updated_at)}</span><p className="text-muted">{h.note}</p></li>))}</ul>
        </details>
      )}
    </section>
  );
}
