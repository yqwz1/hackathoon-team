import { AlertTriangle, CheckCircle2, CircleDashed, Loader2, ShieldAlert, UserCheck, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import type { EvidenceStatus, FunctionalState, RemediationStatus, Review, Severity } from "../lib/types";

export const SEV_HEX: Record<Severity, string> = { critical: "#EF6666", high: "#F6AA61", medium: "#E4C265", low: "#72A9EB", info: "#94A3B8" };

export function SeverityTag({ sev }: { sev: Severity }) {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium" style={{ color: SEV_HEX[sev] }}>
      <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: SEV_HEX[sev] }} />
      {t(`sev.${sev}` as never)}
    </span>
  );
}

const RS_STYLE: Record<RemediationStatus, string> = {
  none: "text-muted border-line", fix_suggested: "text-teal border-teal/40", fix_applied: "text-ink border-line",
  still_detected: "text-sev-critical border-sev-critical/50", not_detected_after_fix: "text-emerald border-emerald/40",
  functional_test_passed: "text-navy bg-emerald border-emerald", functional_test_failed: "text-sev-critical border-sev-critical/50",
  manual_verification_required: "text-muted border-line",
};

export function RemediationTag({ s }: { s: RemediationStatus }) {
  const { t } = useI18n();
  const Icon = s === "functional_test_passed" || s === "not_detected_after_fix" ? CheckCircle2 : s === "functional_test_failed" || s === "still_detected" ? XCircle : null;
  return (
    <span title={t(`rsd.${s}` as never)} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${RS_STYLE[s]}`}>
      {Icon && <Icon size={13} aria-hidden />}
      {t(`rs.${s}` as never)}
    </span>
  );
}

export function EvidenceTag({ s }: { s: EvidenceStatus }) {
  const { t } = useI18n();
  const strong = s === "independently_verified" || s === "corroborated";
  return <span title={t(`esd.${s}` as never)} className={`whitespace-nowrap text-xs ${strong ? "text-ink" : "text-muted"}`}>{t(`es.${s}` as never)}</span>;
}

export function Loading({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <div role="status" className="flex items-center gap-3 py-16 text-muted">
      <Loader2 className="animate-spin" size={20} aria-hidden /> {label ?? t("common.loading")}
    </div>
  );
}

export function ErrorState({ message, onRetry, notFound }: { message: string; onRetry?: () => void; notFound?: boolean }) {
  const { t } = useI18n();
  return (
    <div role="alert" className="panel flex max-w-2xl flex-col gap-3 border-sev-critical/40 p-6">
      <div className="flex items-center gap-2 font-semibold text-sev-critical">
        <AlertTriangle size={18} aria-hidden /> {notFound ? t("common.notFound") : t("common.error")}
      </div>
      {!notFound && <p className="text-sm text-muted">{message}</p>}
      <div className="flex gap-3">
        {onRetry && !notFound && <button className="btn-quiet" onClick={onRetry}>{t("common.retry")}</button>}
        <Link className="btn-quiet" to="/start">{t("common.newScan")}</Link>
      </div>
    </div>
  );
}

export function Empty({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-[10px] border border-dashed border-line p-8 text-muted">
      {icon ?? <CircleDashed size={22} aria-hidden />}
      <div className="max-w-prose">{children}</div>
    </div>
  );
}

export function PageHead({ title, lead, actions }: { title: string; lead?: string; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        <h1 className="h-page">{title}</h1>
        {lead && <p className="mt-2 text-muted">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

/** Source lines with the flagged line marked by a severity bar — the product's signature "evidence line". */
export function EvidenceLines({ lines, sev, animate }: { lines: { line: number; text: string; highlight?: boolean }[]; sev: Severity; animate?: boolean }) {
  return (
    <pre dir="ltr" className="overflow-x-auto rounded-md border border-line bg-navy py-3 font-mono text-[0.82rem] leading-6">
      {lines.map((l) => (
        <div key={l.line} className="relative flex pe-4">
          {l.highlight && (
            <span aria-hidden className={`absolute inset-y-0 left-0 right-0 ${animate ? "anim-sweep" : ""}`} style={{ background: `${SEV_HEX[sev]}1f` }} />
          )}
          <span aria-hidden className="relative w-1 shrink-0" style={{ background: l.highlight ? SEV_HEX[sev] : "transparent" }} />
          <span className="relative w-12 shrink-0 select-none pe-3 text-right text-muted/60">{l.line}</span>
          <code className="relative whitespace-pre text-ink/90">{l.text || " "}</code>
        </div>
      ))}
    </pre>
  );
}

export function DiffView({ diff }: { diff: string }) {
  const rows = diff.replace(/\n$/, "").split("\n");
  return (
    <pre dir="ltr" aria-label="Code diff" className="overflow-x-auto rounded-md border border-line bg-navy py-3 font-mono text-[0.82rem] leading-6">
      {rows.map((r, i) => {
        const cls = r.startsWith("+++") || r.startsWith("---") ? "text-muted" : r.startsWith("@@") ? "text-teal"
          : r.startsWith("+") ? "bg-emerald/10 text-emerald" : r.startsWith("-") ? "bg-sev-critical/10 text-sev-critical" : "text-ink/80";
        return <div key={i} className={`whitespace-pre px-4 ${cls}`}>{r || " "}</div>;
      })}
    </pre>
  );
}

export function SecretNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-md border border-sev-high/40 bg-sev-high/5 p-3 text-sm text-ink">
      <ShieldAlert size={18} className="mt-0.5 shrink-0 text-sev-high" aria-hidden /> {children}
    </p>
  );
}

/** Plain-language explanation of both status scales, so first-time users can read every label. */
export function StatusLegend() {
  const { t } = useI18n();
  const ev: EvidenceStatus[] = ["independently_verified", "corroborated", "scanner_reported", "potential_weakness", "manual_review_required", "not_assessed"];
  const rs: RemediationStatus[] = ["fix_suggested", "fix_applied", "not_detected_after_fix", "functional_test_passed", "still_detected", "functional_test_failed", "manual_verification_required"];
  return (
    <details className="panel group p-5 text-sm">
      <summary className="cursor-pointer select-none font-medium marker:text-teal">{t("legend.h")}</summary>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="font-semibold">{t("legend.evidence")}</h3>
          <dl className="mt-2 space-y-2">{ev.map((s) => (
            <div key={s}><dt><EvidenceTag s={s} /></dt><dd className="text-muted">{t(`esd.${s}` as never)}</dd></div>))}</dl>
        </div>
        <div>
          <h3 className="font-semibold">{t("legend.fix")}</h3>
          <dl className="mt-2 space-y-2">{rs.map((s) => (
            <div key={s}><dt><RemediationTag s={s} /></dt><dd className="mt-1 text-muted">{t(`rsd.${s}` as never)}</dd></div>))}</dl>
        </div>
      </div>
    </details>
  );
}

const RV_STYLE: Record<string, string> = {
  confirmed_issue: "border-sev-critical/50 text-sev-critical", intended_behavior: "border-teal/50 text-teal",
  false_positive: "border-line text-ink", accepted_risk: "border-sev-medium/50 text-sev-medium",
  needs_investigation: "border-sev-high/50 text-sev-high",
};

/** Human review decision — visually distinct from automated statuses (person icon, "Human review decision" tooltip). */
export function ReviewTag({ review }: { review?: Review | null }) {
  const { t } = useI18n();
  if (!review) return <span className="whitespace-nowrap text-xs text-muted">{t("rv.pending_review")}</span>;
  return (
    <span title={t("rv.by")} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-dashed px-2 py-0.5 text-xs font-medium ${RV_STYLE[review.status]}`}>
      <UserCheck size={13} aria-hidden /><span className="sr-only">{t("rv.by")}: </span>{t(`rv.${review.status}` as never)}
    </span>
  );
}

export function FunctionalTag({ s }: { s: FunctionalState }) {
  const { t } = useI18n();
  const cls = s === "passed" ? "text-emerald" : s === "failed" ? "text-sev-critical" : "text-muted";
  return <span className={`whitespace-nowrap text-xs ${cls}`}>{t(`ft.${s}` as never)}</span>;
}

// Latin/code runs inside Arabic sentences (e.g. "USING (true)", "auth.uid() = author_id") are isolated as LTR so their
// parentheses and punctuation do not get re-ordered by the bidi algorithm.
const W = String.raw`[A-Za-z_$](?:[\w$\-/:@']|\.(?=[\w$]))*(?:\s*\((?:[^()]|\([^()]*\))*\))?`;   // a dot only inside a word, never a sentence's full stop
const LATIN_RUN = new RegExp(`${W}(?:\\s*(?:=|,)?\\s*${W})*`, "g");
export function Bidi({ text }: { text: string }) {
  const { lang } = useI18n();
  if (lang !== "ar") return <>{text}</>;
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LATIN_RUN)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push(<bdi key={m.index} dir="ltr">{m[0]}</bdi>);
    last = m.index! + m[0].length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}
