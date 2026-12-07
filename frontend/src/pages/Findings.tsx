import { RotateCcw, Search } from "lucide-react";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useScan } from "../components/ScanContext";
import { Empty, EvidenceTag, PageHead, RemediationTag, ReviewTag, SeverityTag, SEV_HEX } from "../components/ui";
import { useI18n } from "../lib/i18n";
import { REVIEW_STATUSES, SEV_ORDER, type Finding, type Severity } from "../lib/types";

// Only these query parameters are read or written. Values are validated; nothing sensitive (code, secrets, session) is ever put in the URL.
const SAFE_Q = /[^\p{L}\p{N}\s._\-/:@#+]/gu;
export const cleanQuery = (v: string) => v.replace(SAFE_Q, "").slice(0, 80);
const REVIEW_FILTERS = ["pending_review", ...REVIEW_STATUSES] as const;

export function matchesQuery(f: Finding, q: string) {
  if (!q) return true;
  const hay = `${f.id} ${f.file} ${f.rule_id} ${f.title} ${f.title_ar ?? ""} ${f.cwe ?? ""} ${f.package ?? ""}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

export default function Findings() {
  const { scan } = useScan();
  const { t, tk, lang } = useI18n();
  const [params, setParams] = useSearchParams();
  const all = scan.findings ?? [];
  const engines = [...new Set(all.map((f) => f.engine))];

  const rawSev = params.get("sev"), rawEng = params.get("engine"), rawRev = params.get("review"), rawQ = params.get("q") ?? "";
  const sev = rawSev && (SEV_ORDER as string[]).includes(rawSev) ? rawSev as Severity : "all";
  const engine = rawEng && engines.includes(rawEng as Finding["engine"]) ? rawEng : "all";
  const review = rawRev && (REVIEW_FILTERS as readonly string[]).includes(rawRev) ? rawRev : "all";
  const q = cleanQuery(rawQ);
  const invalid = (rawSev && sev === "all") || (rawEng && engine === "all") || (rawRev && review === "all") || rawQ !== q;

  const update = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(params);
    if (!value || value === "all") next.delete(key); else next.set(key, value);
    for (const k of [...next.keys()]) if (!["sev", "engine", "review", "q"].includes(k)) next.delete(k);
    setParams(next, { replace });
  };
  const reset = () => setParams(new URLSearchParams());
  const active = sev !== "all" || engine !== "all" || review !== "all" || !!q;

  const list = useMemo(() => all.filter((f) =>
    (sev === "all" || f.severity === sev) && (engine === "all" || f.engine === engine) &&
    (review === "all" || (review === "pending_review" ? !f.review : f.review?.status === review)) && matchesQuery(f, q)),
    [all, q, sev, engine, review]);
  const reviewed = all.filter((f) => f.review).length;

  return (
    <div>
      <PageHead title={t("find.h")} lead={`${scan.project_name} · ${t("rv.counts", { r: reviewed, p: all.length - reviewed })}`} />
      {all.length === 0 ? <Empty>{t("find.none")}</Empty> : (<>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <label className="relative min-w-[16rem] flex-1">
            <span className="sr-only">{t("find.search")}</span>
            <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input className="field w-full ps-9" value={q} onChange={(e) => update("q", cleanQuery(e.target.value), true)} placeholder={t("find.search")} maxLength={80} />
          </label>
          <div role="group" aria-label={t("find.col.sev")} className="flex flex-wrap gap-1">
            {(["all", ...SEV_ORDER.filter((s) => all.some((f) => f.severity === s))] as const).map((s) => (
              <button key={s} aria-pressed={sev === s} onClick={() => update("sev", s)}
                className={`min-h-[2.25rem] rounded-[6px] border px-3 py-1.5 text-sm ${sev === s ? "border-lavender/70 bg-violet-soft text-ink" : "border-line text-muted hover:text-ink"}`}>
                {s === "all" ? t("find.all") : t(`sev.${s}` as never)}
              </button>
            ))}
          </div>
          <select className="field" value={engine} onChange={(e) => update("engine", e.target.value)} aria-label={t("detail.engine")}>
            <option value="all">{t("find.engineAll")}</option>
            {engines.map((e) => <option key={e} value={e}>{tk(`eng.${e}`, e)} ({e})</option>)}
          </select>
          <select className="field" value={review} onChange={(e) => update("review", e.target.value)} aria-label={t("find.col.review")} data-testid="review-filter">
            <option value="all">{t("find.reviewAll")}</option>
            {REVIEW_FILTERS.map((r) => <option key={r} value={r}>{t(`rv.${r}` as never)}</option>)}
          </select>
        </div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p role="status" aria-live="polite" data-testid="result-count" className="tabular-nums">
            {t("find.showing", { n: list.length, total: all.length })}
          </p>
          {active && <button className="btn-ghost py-1" onClick={reset} data-testid="reset-filters"><RotateCcw size={14} aria-hidden />{t("find.reset")}</button>}
        </div>
        {invalid && <p className="mb-4 text-sm text-sev-medium" role="note">{t("find.invalidParams")}</p>}
        {list.length === 0 ? (
          <Empty><p>{t("find.empty")}</p><button className="btn-quiet mt-3" onClick={reset}>{t("find.reset")}</button></Empty>
        ) : (
          <div className="panel-accent overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <caption className="sr-only">{t("find.showing", { n: list.length, total: all.length })}</caption>
              <thead className="bg-[#0D1324] text-start text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t("find.col.sev")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t("find.col.finding")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t("find.col.location")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t("find.col.fix")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t("find.col.review")}</th>
                </tr>
              </thead>
              <tbody>
                {list.map((f) => (
                  <tr key={f.id} className="border-t border-line transition-colors hover:bg-violet/[0.05]">
                    <td className="border-s-2 px-4 py-3 align-top" style={{ borderInlineStartColor: SEV_HEX[f.severity] }}><SeverityTag sev={f.severity} /></td>
                    <td className="px-4 py-3 align-top">
                      <Link to={`/scan/${scan.id}/findings/${f.id}`} className="font-medium hover:text-lavender">
                        <span className="font-mono text-muted">{f.id}</span> {lang === "ar" && f.title_ar ? f.title_ar : f.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted"><span>{f.cwe}</span><EvidenceTag s={f.status} /><span>{tk(`eng.${f.engine}`, f.engine)}</span></div>
                    </td>
                    <td className="px-4 py-3 align-top font-mono text-xs text-muted" dir="ltr">{f.file}{f.line ? `:${f.line}` : ""}</td>
                    <td className="px-4 py-3 align-top"><RemediationTag s={f.remediation_status} /></td>
                    <td className="px-4 py-3 align-top"><ReviewTag review={f.review} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </>)}
    </div>
  );
}
