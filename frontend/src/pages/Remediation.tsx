import { CheckCircle2, Download, FlaskConical, Loader2, Sparkles, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useScan } from "../components/ScanContext";
import { Bidi, DiffView, Empty, PageHead, RemediationTag, SEV_HEX, SeverityTag } from "../components/ui";
import { useAsync } from "../components/useAsync";
import { get, post } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useConfig } from "../components/ConfigContext";
import { SEV_ORDER, type Proposal, type RemediationStatus, type Verification } from "../lib/types";

interface Cmp { before: { total: number; by_severity: Record<string, number> }; after: { total: number; by_severity: Record<string, number> }; note: string; note_ar?: string }
interface ApplyResult { finding_id: string; status: string; detail: string; detail_ar?: string; follow_up?: { en?: string | null; ar?: string | null }; verification?: Verification }

/** The four honest verification levels as a pipeline, driven only by the finding's real remediation status. */
function FixPipeline({ status }: { status: RemediationStatus }) {
  const { t } = useI18n();
  if (status === "manual_verification_required" || status === "none") return null;
  const steps = [t("rs.fix_suggested"), t("rs.fix_applied"), t("sr.h"), t("ft.h")];
  const reached = { fix_suggested: 1, fix_applied: 2, still_detected: 3, not_detected_after_fix: 3, functional_test_failed: 4, functional_test_passed: 4 }[status as string] ?? 0;
  const failAt = status === "still_detected" ? 3 : status === "functional_test_failed" ? 4 : 0;
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label={t("legend.fix")} data-testid="fix-pipeline">
      {steps.map((label, i) => {
        const n = i + 1, done = n <= reached && n !== failAt, fail = n === failAt;
        const ok = done && (n < 3 || status === "functional_test_passed" || (n === 3 && reached >= 3));
        return (
          <li key={label} aria-current={n === reached ? "step" : undefined}
            className={`relative rounded-[6px] border px-3 py-2.5 text-xs ${fail ? "border-sev-critical/50 text-sev-critical" : ok ? (n >= 3 ? "border-success/45 text-success" : "border-violet/45 text-lavender") : "border-line text-muted"}`}>
            <span className="font-mono opacity-70">0{n}</span><span className="mt-0.5 block font-medium">{label}</span>
            {i < 3 && <span aria-hidden className={`absolute top-1/2 hidden h-px w-2 -translate-y-1/2 sm:block ltr:-right-2 rtl:-left-2 ${n < reached ? "bg-lavender/60" : "bg-line"}`} />}
          </li>
        );
      })}
    </ol>
  );
}

export default function Remediation() {
  const { scan, reload } = useScan();
  const { t, lang } = useI18n();
  const [params, setParams] = useSearchParams();
  const sel = params.get("f");
  const findings = [...(scan.findings ?? [])].sort((a, b) => Number(b.fix_available) - Number(a.fix_available));
  const f = findings.find((x) => x.id === sel);
  const { aiActive } = useConfig();
  const cmp = useAsync(() => get<Cmp>(`/api/scans/${scan.id}/comparison`), [scan.id, scan.findings]);
  const [prop, setProp] = useState<Proposal | null>(null);
  const [busy, setBusy] = useState<"load" | "apply" | "ai" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<ApplyResult | null>(null);
  const [aiConsent, setAiConsent] = useState(false);

  useEffect(() => {
    setProp(null); setResult(null); setErr(null); setAiConsent(false);
    if (!sel) return;
    setBusy("load");
    get<Proposal>(`/api/scans/${scan.id}/findings/${sel}/remediation?lang=${lang}`)
      .then(setProp).catch((e) => setErr(e.message)).finally(() => setBusy(null));
  }, [sel, scan.id, lang]);

  const apply = async () => {
    if (!prop?.proposal_id) return;
    setBusy("apply"); setErr(null);
    try { setResult(await post<ApplyResult>(`/api/scans/${scan.id}/apply`, { proposal_id: prop.proposal_id, approved: true })); setProp(null); reload(); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  };
  const askAi = async () => {
    if (!f) return;
    setBusy("ai"); setErr(null);
    try { setProp(await post<Proposal>(`/api/scans/${scan.id}/findings/${f.id}/ai-proposal`, { consent: aiConsent, lang })); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(null); }
  };
  const downloadPatch = async () => {
    const text = await get<string>(`/api/scans/${scan.id}/patch`);
    const url = URL.createObjectURL(new Blob([text], { type: "text/x-diff" }));
    const a = document.createElement("a"); a.href = url; a.download = `manaa-${scan.id}.patch`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const done = f && ["functional_test_passed", "not_detected_after_fix"].includes(f.remediation_status);
  const test = result?.verification?.defensive_test;

  return (
    <div className="flex flex-col gap-8">
      <PageHead title={t("rem.h")} lead={t("rem.lead")} actions={<button className="btn-quiet" onClick={downloadPatch}><Download size={16} aria-hidden />{t("rem.patch")}</button>} />

      {cmp.data && (
        <section aria-labelledby="cmp-h" className="panel p-5">
          <h2 id="cmp-h" className="h-sec">{t("rem.compare")}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {(["before", "after"] as const).map((k) => (
              <div key={k}>
                <div className="flex items-baseline justify-between text-sm"><span className="text-muted">{t(k === "before" ? "rem.before" : "rem.after")}</span><span className="text-xl font-semibold tabular-nums">{cmp.data![k].total}</span></div>
                <div className="mt-2 flex h-3 overflow-hidden rounded-[3px] bg-navy" role="img" aria-label={SEV_ORDER.map((s) => `${s} ${cmp.data![k].by_severity[s]}`).join(", ")}>
                  {SEV_ORDER.map((s) => cmp.data![k].by_severity[s] ? <span key={s} style={{ background: SEV_HEX[s], width: `${(cmp.data![k].by_severity[s] / Math.max(cmp.data!.before.total, 1)) * 100}%` }} /> : null)}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">{lang === "ar" && cmp.data.note_ar ? cmp.data.note_ar : cmp.data.note}</p>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <nav aria-label={t("find.h")} className="panel max-h-[640px] overflow-y-auto p-2">
          <ul>{findings.map((x) => (
            <li key={x.id}>
              <button onClick={() => setParams({ f: x.id })} aria-current={x.id === sel ? "true" : undefined}
                className={`flex w-full flex-col gap-1 rounded-[6px] border-s-2 px-3 py-2.5 text-start text-sm ${x.id === sel ? "border-lavender bg-violet-soft" : "border-transparent hover:bg-raised/50"}`}>
                <span className="flex items-center justify-between gap-2"><span className="font-mono text-muted">{x.id}</span><SeverityTag sev={x.severity} /></span>
                <span>{lang === "ar" && x.title_ar ? x.title_ar : x.title}</span>
                <span><RemediationTag s={x.remediation_status} /></span>
              </button>
            </li>))}</ul>
        </nav>

        <section className="min-w-0" aria-live="polite">
          {!f ? <Empty>{t("rem.choose")}</Empty> : (
            <div className="flex flex-col gap-5">
              <div>
                <h2 className="text-lg font-semibold"><span className="font-mono text-muted">{f.id}</span> {lang === "ar" && f.title_ar ? f.title_ar : f.title}</h2>
                <p className="mt-1 font-mono text-sm text-muted" dir="ltr">{f.file}{f.line ? `:${f.line}` : ""}</p>
              </div>
              <FixPipeline status={(result?.status as RemediationStatus | undefined) ?? f.remediation_status} />
              {busy === "load" && <Loader2 className="animate-spin text-muted" aria-label={t("common.loading")} />}
              {err && <p role="alert" className="rounded-[6px] border border-sev-critical/40 p-3 text-sm text-sev-critical">{err}</p>}

              {result && (
                <div className={`rounded-[6px] border p-4 ${result.status === "functional_test_passed" || result.status === "not_detected_after_fix" ? "border-success/50" : "border-sev-critical/50"}`}>
                  <div className="flex items-center gap-2 font-semibold">{t("rem.result")}: <RemediationTag s={result.status as never} /></div>
                  <p className="mt-2 text-sm">{lang === "ar" && result.detail_ar ? result.detail_ar : result.detail}</p>
                  {test && (
                    <div className="mt-3 flex items-start gap-2 text-sm">
                      {test.passed ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" aria-hidden /> : <XCircle size={18} className="mt-0.5 shrink-0 text-sev-critical" aria-hidden />}
                      <div><div className="font-medium">{t("rem.test")}: {test.description[lang]}</div><div className="font-mono text-xs text-muted" dir="ltr">{test.detail}</div></div>
                    </div>
                  )}
                  {result.follow_up?.[lang] && (
                    <div className="mt-3 rounded-[6px] border border-sev-medium/40 bg-sev-medium/5 p-3 text-sm">
                      <div className="font-medium text-sev-medium">{t("rem.followup")}</div><p className="mt-1">{result.follow_up[lang]}</p>
                    </div>)}
                  {result.verification && result.verification.new_findings_in_file.length > 0 && <p className="mt-2 text-sm text-sev-high">{t("rem.newIssues")}</p>}
                </div>
              )}

              {prop && (prop.kind === "template" || prop.kind === "ai") && prop.diff && (
                <div className="flex flex-col gap-4">
                  <p className="flex items-center gap-2 text-sm font-medium">{prop.kind === "ai" ? <Sparkles size={16} className="text-lavender" aria-hidden /> : <CheckCircle2 size={16} className="text-cyan" aria-hidden />}
                    {prop.kind === "ai" ? t("ai.mode.ai", { model: prop.ai_model ?? "Claude" }) : t("rem.reviewed")}</p>
                  <DiffView diff={prop.diff} />
                  {prop.notes && <p className="text-sm text-muted">{prop.notes}</p>}
                  <p className="flex items-start gap-2 text-sm text-muted"><FlaskConical size={16} className="mt-0.5 shrink-0" aria-hidden />
                    {prop.defensive_test ? `${t("rem.test")}: ${prop.defensive_test.description[lang]}` : t("rem.noTest")}</p>
                  <button className="btn-primary w-fit" onClick={apply} disabled={busy === "apply"}>
                    {busy === "apply" ? <><Loader2 size={16} className="animate-spin" aria-hidden />{t("rem.applying")}</> : t("rem.approve")}
                  </button>
                </div>
              )}

              {prop && (prop.kind === "manual" || prop.kind === "none") && !result && (
                <div className="flex flex-col gap-4">
                  <div className="panel p-5">
                    <h3 className="font-semibold">{done ? t("rem.done") : t("rem.manual")}</h3>
                    {prop.context_required && !done && <p className="mt-2 rounded-[6px] border border-sev-medium/40 bg-sev-medium/5 p-3 text-sm">{t("rv.contextHint")}</p>}
                    {prop.steps && prop.steps.length > 0 && !done ? (<>
                      <h4 className="mt-3 text-sm font-semibold">{t("rem.steps")}</h4>
                      <ol className="mt-1 list-decimal space-y-1 ps-5 text-sm" data-testid="rem-steps">{prop.steps.map((x, i) => <li key={i}><Bidi text={x} /></li>)}</ol>
                      {prop.verification && prop.verification.length > 0 && (<>
                        <h4 className="mt-3 text-sm font-semibold">{t("rem.verify")}</h4>
                        <ul className="mt-1 list-disc space-y-1 ps-5 text-sm text-muted">{prop.verification.map((x, i) => <li key={i}><Bidi text={x} /></li>)}</ul></>)}
                    </>) : <p className="mt-2 text-sm">{prop.guidance}</p>}
                    {prop.limitations && <p className="mt-3 text-xs text-muted">{prop.limitations}</p>}
                  </div>
                  {aiActive && !f.is_secret && f.engine !== "osv" && !done && (
                    <div className="flex flex-col gap-3">
                      <label className="flex items-start gap-2 text-sm text-muted"><input type="checkbox" className="mt-1 accent-violet" checked={aiConsent} onChange={(e) => setAiConsent(e.target.checked)} />{t("rem.aiConsent")}</label>
                      <button className="btn-quiet w-fit" disabled={!aiConsent || busy === "ai"} onClick={askAi}>
                        {busy === "ai" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />}{t("rem.ai")}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
