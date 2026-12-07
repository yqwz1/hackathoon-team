import { ArrowLeft, Bot, ExternalLink, Wrench } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useScan } from "../components/ScanContext";
import { ReviewPanel } from "../components/ReviewPanel";
import { Bidi, CodeWindow, ErrorState, EvidenceLines, EvidenceTag, FunctionalTag, Loading, RemediationTag, ReviewTag, SecretNote, SeverityTag } from "../components/ui";
import { useAsync } from "../components/useAsync";
import { get } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { Explanation, Finding } from "../lib/types";

interface Detail { finding: Finding; context: { line: number; text: string; highlight: boolean }[]; explanation: Explanation; }

export default function FindingDetail() {
  const { scan, reload: reloadScan } = useScan();
  const { fid = "" } = useParams();
  const { t, lang } = useI18n();
  const [aud, setAud] = useState<"simple" | "technical">("simple");
  const { data, error, loading, reload, setData } = useAsync(
    () => get<Detail>(`/api/scans/${scan.id}/findings/${encodeURIComponent(fid)}?lang=${lang}&audience=${aud}`), [scan.id, fid, lang, aud]);
  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data) return loading ? <Loading /> : null;
  const { finding: f, explanation: e, context } = data;

  return (
    <article className="flex flex-col gap-8">
      <Link to={`/scan/${scan.id}/findings`} className="btn-ghost w-fit -ms-2"><ArrowLeft size={16} className="rtl:rotate-180" aria-hidden />{t("detail.back")}</Link>
      <header>
        <div className="flex flex-wrap items-center gap-3"><SeverityTag sev={f.severity} /><EvidenceTag s={f.status} /><RemediationTag s={f.remediation_status} /><ReviewTag review={f.review} /></div>
        <h1 className="mt-3 h-page"><span className="font-mono text-muted">{f.id}</span> {e.title}</h1>
        <p className="mt-2 font-mono text-sm text-muted" dir="ltr">{f.file}{f.line ? `:${f.line}` : ""}</p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="ev-h">
            <h2 id="ev-h" className="h-sec mb-3">{t("detail.evidence")}</h2>
            <CodeWindow file={`${f.file}${f.line ? `:${f.line}` : ""}`} badge={f.cwe ? <span className="chip border-violet/40 text-lavender" dir="ltr">{f.cwe}</span> : undefined}>
              {context.length ? <EvidenceLines lines={context} sev={f.severity} /> :
                <p className="rounded-[6px] border border-line bg-[#0A0E1A] p-4 font-mono text-sm" dir="ltr">{f.evidence}</p>}
            </CodeWindow>
            {f.message && (<p className="mt-3 text-sm text-muted">
              <span className="me-1 text-xs">{t("detail.ruleMsg")}:</span>
              <span lang="en" dir="ltr" className="[unicode-bidi:isolate]">{f.message}</span></p>)}
            {f.package && (
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
                <dt className="text-muted">{t("detail.advisories")}</dt><dd className="font-mono" dir="ltr">{f.advisory_ids.join(", ")}</dd>
                <dt className="text-muted">{t("detail.fixedIn")}</dt><dd className="font-mono" dir="ltr">{f.fixed_versions.join(", ") || "—"}</dd>
              </dl>
            )}
          </section>
          <section aria-labelledby="ex-h" className="panel-accent p-6" data-testid="explanation">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="ex-h" className="h-sec">{t("nav.assistant")}</h2>
              <div role="group" className="flex rounded-[6px] border border-line p-0.5 text-sm">
                {(["simple", "technical"] as const).map((a) => (
                  <button key={a} aria-pressed={aud === a} onClick={() => setAud(a)} className={`rounded px-3 py-1 ${aud === a ? "bg-raised text-ink" : "text-muted"}`}>
                    {t(a === "simple" ? "detail.simple" : "detail.technical")}
                  </button>
                ))}
              </div>
            </div>
            <h3 className="mt-5 text-sm font-semibold">{t("ex.detected")}</h3><p className="mt-1 leading-7" data-testid="ex-detected"><Bidi text={e.detected} /></p>
            <h3 className="mt-5 text-sm font-semibold">{t("ex.why")}</h3><p className="mt-1 text-muted"><Bidi text={e.why} /></p>
            {aud === "technical" && e.evidence.length > 0 && (<>
              <h3 className="mt-5 text-sm font-semibold">{t("ex.evidence")}</h3>
              <ul className="mt-1 list-disc space-y-1 ps-5 text-sm text-muted">{e.evidence.map((x, i) => <li key={i}><Bidi text={x} /></li>)}</ul></>)}
            <h3 className="mt-5 text-sm font-semibold">{t("ex.impact")}</h3><p className="mt-1 text-muted" data-testid="ex-impact"><Bidi text={e.impact} /></p>
            {e.context_required && e.context_question && (
              <div className="mt-5 rounded-[6px] border border-sev-medium/40 bg-sev-medium/5 p-3 text-sm" data-testid="ex-context">
                <div className="font-semibold text-sev-medium">{t("ex.context")}</div><p className="mt-1"><Bidi text={e.context_question} /></p></div>)}
            <h3 className="mt-5 text-sm font-semibold">{t("ex.remediation")}</h3>
            <ol className="mt-1 list-decimal space-y-1 ps-5 text-muted" data-testid="ex-remediation">{e.remediation.map((x, i) => <li key={i}><Bidi text={x} /></li>)}</ol>
            <h3 className="mt-5 text-sm font-semibold">{t("ex.verification")}</h3>
            <ul className="mt-1 list-disc space-y-1 ps-5 text-muted">{e.verification.map((x, i) => <li key={i}><Bidi text={x} /></li>)}</ul>
            <h3 className="mt-5 text-sm font-semibold">{t("ex.limits")}</h3>
            <ul className="mt-1 list-disc space-y-1 ps-5 text-muted">{e.limitations_list.map((x, i) => <li key={i}><Bidi text={x} /></li>)}</ul>
            {e.secret_notice && <div className="mt-5"><SecretNote>{e.secret_notice}</SecretNote></div>}
            {f.verification?.baseline_test && (
              <div className="mt-5 rounded-[6px] border border-line bg-navy p-3 text-sm">
                <div className="font-medium">{t("es.independently_verified")}</div>
                <p className="mt-1 text-muted">{f.verification.baseline_test.description[lang]}</p>
                <p className="mt-1 font-mono text-xs text-muted" dir="ltr">{f.verification.baseline_test.detail}</p>
              </div>)}
            <p className="mt-3 text-xs text-muted">{t(`esd.${f.status}` as never)}</p>
            <p className="mt-5 text-xs text-muted">{t("detail.ruleBased")}</p>
          </section>
          <ReviewPanel scanId={scan.id} finding={f} contextRequired={e.context_required}
            onChange={(r) => { setData({ ...data, finding: { ...f, review: r } }); reloadScan(); }} />
        </div>
        <aside className="flex flex-col gap-4">
          <div className="panel p-5 text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              <dt className="text-muted">CWE</dt>
              <dd>{e.cwe_url ? <a className="link inline-flex items-center gap-1" href={e.cwe_url} target="_blank" rel="noreferrer noopener">{e.cwe} <ExternalLink size={13} aria-hidden /></a> : e.cwe}<div className="text-xs text-muted">{e.cwe_name}</div></dd>
              <dt className="text-muted">OWASP</dt><dd>{e.owasp}</dd>
              <dt className="text-muted">{t("detail.engine")}</dt><dd className="font-mono text-xs" dir="ltr">{f.engine} · {f.rule_id}</dd>
              {f.corroborated_by.length > 0 && <><dt className="text-muted">{t("detail.corroborated")}</dt><dd>{f.corroborated_by.join(", ")}</dd></>}
              <dt className="text-muted">{t("sr.h")}</dt><dd>{t(`sr.${f.static_recheck ?? "not_rechecked"}` as never)}</dd>
              <dt className="text-muted">{t("ft.h")}</dt><dd><FunctionalTag s={f.functional_test ?? "not_available"} /></dd>
            </dl>
            <p className="mt-3 text-xs text-muted">{t("sr.note")}</p>
          </div>
          <Link to={`/scan/${scan.id}/remediation?f=${f.id}`} className="btn-primary"><Wrench size={16} aria-hidden />{t("detail.remediate")}</Link>
          <Link to={`/scan/${scan.id}/assistant?q=${encodeURIComponent((lang === "ar" ? "اشرح " : "Explain ") + f.id)}`} className="btn-quiet"><Bot size={16} aria-hidden />{t("detail.ask")}</Link>
          {f.references.length > 0 && (
            <div className="text-sm"><h3 className="font-semibold">{t("detail.refs")}</h3>
              <ul className="mt-2 space-y-1">{f.references.map((r) => <li key={r}><a className="link break-all" href={r} target="_blank" rel="noreferrer noopener">{r}</a></li>)}</ul></div>
          )}
        </aside>
      </div>
    </article>
  );
}
