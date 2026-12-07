import { Printer } from "lucide-react";
import { useScan } from "../components/ScanContext";
import { LogoMark } from "../components/Logo";
import { ErrorState, EvidenceTag, Loading, RemediationTag, ReviewTag, SeverityTag, SEV_HEX } from "../components/ui";
import { useAsync } from "../components/useAsync";
import { get } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { CoverageBreakdown } from "../components/CoverageBreakdown";
import { SEV_ORDER, type Coverage, type Finding, type FunctionalState, type ReviewCounts, type ScannerStatus } from "../lib/types";

interface Report {
  report_type: string; generated_at: string; project_name: string; scan_id: string; source: string; source_fingerprint_sha256: string;
  scan_timestamp: string; scanners: ScannerStatus[]; ruleset_version: string; app_version: string; findings_summary: Record<string, number>;
  findings: Finding[]; coverage: Coverage; comparison: { before: { total: number }; after: { total: number } };
  references: string[]; disclaimer: { en: string; ar: string }; report_title: { en: string; ar: string };
  reviews: ReviewCounts; counts: { functional_tests: Record<FunctionalState, number>; static_recheck: Record<string, number> };
}

export default function ReportPage() {
  const { scan } = useScan();
  const { t, tk, lang } = useI18n();
  const { data: r, error, reload } = useAsync(() => get<Report>(`/api/scans/${scan.id}/report`), [scan.id]);
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!r) return <Loading />;
  const fmt = (s: string) => new Date(s).toLocaleString(lang === "ar" ? "ar-SA" : "en-GB", { dateStyle: "long", timeStyle: "short" });
  const verified = r.findings.filter((f) => f.remediation_status === "functional_test_passed").length;
  const indep = r.findings.filter((f) => f.status === "independently_verified").length;
  const follow = r.findings.filter((f) => f.follow_up);
  const notDet = r.findings.filter((f) => f.remediation_status === "not_detected_after_fix").length;
  const Row = ({ k, v, mono }: { k: string; v: string; mono?: boolean }) => (
    <><dt className="text-muted">{k}</dt><dd className={mono ? "break-all font-mono text-xs" : ""} dir={mono ? "ltr" : undefined}>{v}</dd></>
  );

  return (
    <div>
      <div className="no-print mb-6 flex justify-end"><button className="btn-primary" onClick={() => window.print()}><Printer size={16} aria-hidden />{t("rep.print")}</button></div>
      <article className="print-sheet panel-accent mx-auto max-w-4xl overflow-hidden">
        <header className="relative flex flex-wrap items-center justify-between gap-6 overflow-hidden border-b border-line bg-gradient-to-br from-[#1B1340] via-surface to-[#0B1A26] px-5 py-8 sm:px-10">
          {/* passport seal: concentric rings with traces; identity only, it certifies nothing */}
          <svg aria-hidden viewBox="0 0 200 200" className="no-print pointer-events-none absolute -end-10 -top-10 h-56 w-56 opacity-60">
            <circle cx="100" cy="100" r="90" fill="none" stroke="#8B5CF6" strokeOpacity=".35" strokeDasharray="2 7" />
            <circle cx="100" cy="100" r="70" fill="none" stroke="#22D3EE" strokeOpacity=".25" />
            <circle cx="100" cy="100" r="50" fill="none" stroke="#A78BFA" strokeOpacity=".25" strokeDasharray="14 6" />
            <path d="M10 100h30l10-10h20M190 100h-30l-10 10h-20M100 10v30l10 10" fill="none" stroke="#A78BFA" strokeOpacity=".3" />
          </svg>
          <div className="relative flex items-center gap-5">
            <span className="grid h-16 w-16 place-items-center rounded-[8px] border border-violet/40 bg-navy/70"><LogoMark size={44} /></span>
            <div><h1 className="text-xl font-semibold sm:text-2xl" data-testid="report-title">{r.report_title[lang]}</h1><p className="meta mt-1">MANA'A · <span lang="ar">مناعة</span> · {r.app_version}</p></div>
          </div>
          <p className="relative text-sm text-muted">{t("rep.generated")}: {fmt(r.generated_at)}</p>
        </header>
        <div className="p-5 sm:p-10">

        <section className="rounded-[6px] border border-sev-medium/35 bg-sev-medium/5 p-4 text-sm" aria-labelledby="disc-h" data-testid="report-disclaimer">
          <h2 id="disc-h" className="font-semibold">{t("rep.what")}</h2>
          <ul className="mt-1 list-disc space-y-0.5 ps-5">
            <li>{t("rep.p1")}</li><li>{t("rep.p2")}</li><li>{t("rep.p3")}</li><li>{t("rep.p4")}</li>
          </ul>
          <p className="mt-2 text-muted"><strong>{t("rep.disclaimer")}:</strong> {r.disclaimer[lang]}</p>
        </section>

        <dl className="mt-8 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-[minmax(9rem,auto)_minmax(0,1fr)] sm:gap-y-2">
          <Row k={t("rep.project")} v={`${r.project_name}${r.source === "demo" ? ` (${t("common.demo")})` : ""}`} />
          <Row k={t("rep.scanId")} v={r.scan_id} mono />
          <Row k={t("rep.fp")} v={r.source_fingerprint_sha256} mono />
          <Row k={t("rep.when")} v={fmt(r.scan_timestamp)} />
          <Row k={t("rep.ruleset")} v={`manaa-rules ${r.ruleset_version}`} mono />
        </dl>

        <h2 className="mt-10 h-sec">{t("rep.engines")}</h2>
        <table className="mt-3 w-full text-sm"><tbody>
          {r.scanners.map((s) => (
            <tr key={s.engine} className="border-b border-line"><td className="py-2">{tk(`eng.${s.engine}`, s.name)}</td><td className="break-all py-2 font-mono text-xs" dir="ltr">{s.engine} {s.version ?? ""}</td>
              <td className="whitespace-nowrap py-2 text-end [overflow-wrap:normal]">{t(`st.${s.status}` as never)}</td></tr>))}
        </tbody></table>

        <h2 className="mt-10 h-sec">{t("rep.summary")}</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {SEV_ORDER.filter((s) => s !== "info").map((s) => (
            <div key={s} className="break-inside-avoid rounded-[6px] border border-line bg-navy/50 p-4" style={{ borderTopColor: SEV_HEX[s], borderTopWidth: 2 }}>
              <span className="text-2xl font-semibold tabular-nums">{r.findings_summary[s]}</span>
              <div className="mt-1"><SeverityTag sev={s} /></div>
            </div>))}
        </div>

        <h2 className="mt-10 h-sec">{t("rep.remediation")}</h2>
        <p className="mt-2 text-sm">{lang === "ar"
          ? `قبل: ${r.comparison.before.total} نتيجة في الكود · بعد نسخة العمل: ${r.comparison.after.total} · نجح الاختبار الوظيفي: ${verified} · لم تعد مرصودة (تحليل ثابت فقط): ${notDet} · نقاط ضعف تم التحقق منها بشكل مستقل: ${indep}`
          : `Before: ${r.comparison.before.total} code findings · After (working copy): ${r.comparison.after.total} · Functional test passed: ${verified} · No longer detected (static only): ${notDet} · Independently verified weaknesses: ${indep}`}</p>
        {follow.length > 0 && (<>
          <h3 className="mt-4 text-sm font-semibold">{t("rem.followup")}</h3>
          <ul className="mt-1 list-disc space-y-1 ps-5 text-sm">{follow.map((f) => <li key={f.id}><span className="font-mono">{f.id}</span>: {f.follow_up}</li>)}</ul>
        </>)}

        <h3 className="mt-6 text-sm font-semibold">{t("rep.tests")}</h3>
        <p className="mt-1 text-sm" data-testid="report-tests">
          {t("sr.h")}: {(["not_rechecked", "not_detected", "still_detected"] as const).map((k) => `${t(`sr.${k}`)} ${r.counts.static_recheck[k] ?? 0}`).join(" · ")}<br />
          {t("ft.h")}: {(["not_run", "passed", "failed", "not_available"] as const).map((k) => `${t(`ft.${k}`)} ${r.counts.functional_tests[k] ?? 0}`).join(" · ")}
        </p>
        <p className="mt-1 text-xs text-muted">{t("sr.note")}</p>

        <h2 className="mt-10 h-sec">{t("rep.reviews")}</h2>
        <p className="mt-2 text-sm">{t("rv.counts", { r: r.reviews.reviewed, p: r.reviews.pending })}</p>
        {r.reviews.reviewed === 0 ? <p className="mt-1 text-sm text-muted">{t("rep.noReviews")}</p> : (
          <ul className="mt-2 space-y-2 text-sm" data-testid="report-reviews">{r.findings.filter((f) => f.review).map((f) => (
            <li key={f.id} className="break-inside-avoid border-s-2 border-dashed border-line ps-3">
              <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs">{f.id}</span><ReviewTag review={f.review} />
                <span className="text-xs text-muted">{t("rv.by")} · {fmt(f.review!.updated_at)}</span></div>
              <p className="mt-1">{f.review!.note}</p>
            </li>))}</ul>)}
        <p className="mt-2 text-xs text-muted">{t("rv.notVerification")}</p>

        <h2 className="mt-10 h-sec">{t("rep.list")}</h2>
        <div className="overflow-x-auto"><table className="mt-3 w-full text-sm">
          <tbody>{r.findings.map((f) => (
            <tr key={f.id} className="break-inside-avoid border-b border-line align-top">
              <td className="py-2 pe-3 font-mono text-xs text-muted">{f.id}</td>
              <td className="py-2 pe-3"><div>{lang === "ar" && f.title_ar ? f.title_ar : f.title}</div>
                <div className="font-mono text-xs text-muted" dir="ltr">{f.file}{f.line ? `:${f.line}` : ""} · {f.cwe}</div></td>
              <td className="py-2 pe-3"><SeverityTag sev={f.severity} /><div><EvidenceTag s={f.status} /></div></td>
              <td className="py-2 text-end"><RemediationTag s={f.remediation_status} />{f.review && <div className="mt-1"><ReviewTag review={f.review} /></div>}</td>
            </tr>))}</tbody>
        </table></div>

        <h2 className="mt-10 h-sec">{t("rep.coverage")}</h2>
        <div className="mt-3"><CoverageBreakdown cov={r.coverage} print /></div>
        <ul className="mt-4 list-disc space-y-1 ps-5 text-sm">
          <li>{t("dash.deps")}: {t(`cov.${r.coverage.dependency_coverage}` as never)}</li>
          {(lang === "ar" && r.coverage.notes_ar ? r.coverage.notes_ar : r.coverage.notes).map((n, i) => <li key={i}>{n}</li>)}
        </ul>

        <h2 className="mt-10 h-sec">{t("rep.refs")}</h2>
        <ul className="mt-2 text-sm">{r.references.map((x) => <li key={x}><a className="link" href={x} target="_blank" rel="noreferrer noopener">{x}</a></li>)}</ul>
        </div>
      </article>
    </div>
  );
}
