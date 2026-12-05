import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useScan } from "../components/ScanContext";
import { Empty, EvidenceTag, PageHead, RemediationTag, SeverityTag } from "../components/ui";
import { useI18n } from "../lib/i18n";
import { SEV_ORDER, type Severity } from "../lib/types";

export default function Findings() {
  const { scan } = useScan();
  const { t, lang } = useI18n();
  const [q, setQ] = useState("");
  const [sev, setSev] = useState<Severity | "all">("all");
  const [engine, setEngine] = useState("all");
  const all = scan.findings ?? [];
  const engines = [...new Set(all.map((f) => f.engine))];
  const list = useMemo(() => all.filter((f) =>
    (sev === "all" || f.severity === sev) && (engine === "all" || f.engine === engine) &&
    (!q || `${f.id} ${f.file} ${f.rule_id} ${f.title} ${f.title_ar ?? ""}`.toLowerCase().includes(q.toLowerCase()))), [all, q, sev, engine]);

  return (
    <div>
      <PageHead title={t("find.h")} lead={`${all.length} · ${scan.project_name}`} />
      {all.length === 0 ? <Empty>{t("find.none")}</Empty> : (<>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <label className="relative min-w-[16rem] flex-1">
            <span className="sr-only">{t("find.search")}</span>
            <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input className="field w-full ps-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("find.search")} />
          </label>
          <div role="group" aria-label={t("find.col.sev")} className="flex flex-wrap gap-1">
            {(["all", ...SEV_ORDER.filter((s) => all.some((f) => f.severity === s))] as const).map((s) => (
              <button key={s} aria-pressed={sev === s} onClick={() => setSev(s as Severity | "all")}
                className={`rounded-md border px-3 py-1.5 text-sm ${sev === s ? "border-teal bg-raised text-ink" : "border-line text-muted hover:text-ink"}`}>
                {s === "all" ? t("find.all") : t(`sev.${s}` as never)}
              </button>
            ))}
          </div>
          <select className="field" value={engine} onChange={(e) => setEngine(e.target.value)} aria-label={t("detail.engine")}>
            <option value="all">{t("find.all")}</option>
            {engines.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
        {list.length === 0 ? <Empty>{t("find.empty")}</Empty> : (
          <div className="overflow-x-auto rounded-[10px] border border-line">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-surface text-start text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t("find.col.sev")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t("find.col.finding")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t("find.col.location")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium">{t("find.col.fix")}</th>
                </tr>
              </thead>
              <tbody>
                {list.map((f) => (
                  <tr key={f.id} className="border-t border-line hover:bg-surface/60">
                    <td className="px-4 py-3 align-top"><SeverityTag sev={f.severity} /></td>
                    <td className="px-4 py-3 align-top">
                      <Link to={`/scan/${scan.id}/findings/${f.id}`} className="font-medium hover:text-emerald">
                        <span className="font-mono text-muted">{f.id}</span> {lang === "ar" && f.title_ar ? f.title_ar : f.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted"><span>{f.cwe}</span><EvidenceTag s={f.status} /><span>{f.engine}</span></div>
                    </td>
                    <td className="px-4 py-3 align-top font-mono text-xs text-muted" dir="ltr">{f.file}{f.line ? `:${f.line}` : ""}</td>
                    <td className="px-4 py-3 align-top"><RemediationTag s={f.remediation_status} /></td>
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
