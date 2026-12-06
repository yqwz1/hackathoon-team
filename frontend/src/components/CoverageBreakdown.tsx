import { useI18n } from "../lib/i18n";
import { COVERAGE_CLASSES, type Coverage } from "../lib/types";

/** One coverage view for the dashboard and the Security Passport, derived only from the scan inventory. */
export function CoverageBreakdown({ cov, print }: { cov: Coverage; print?: boolean }) {
  const { t, lang } = useI18n();
  if (!cov.breakdown || cov.discovered_total === undefined) return null;
  const sum = COVERAGE_CLASSES.reduce((a, c) => a + (cov.breakdown![c] ?? 0), 0);
  return (
    <div className="flex flex-col gap-4 text-sm" data-testid="coverage-breakdown">
      <table className="w-full">
        <caption className="sr-only">{t("cov.h")}</caption>
        <tbody>
          {COVERAGE_CLASSES.map((c) => (
            <tr key={c} className="border-b border-line">
              <th scope="row" className="py-2 pe-3 text-start font-normal">{t(`cov.class.${c}` as never)}</th>
              <td className="py-2 text-end tabular-nums" data-testid={`cov-${c}`}>{cov.breakdown![c] ?? 0}</td>
            </tr>
          ))}
          <tr><th scope="row" className="py-2 pe-3 text-start font-semibold">{t("cov.discovered")}</th>
            <td className="py-2 text-end font-semibold tabular-nums" data-testid="cov-total">{cov.discovered_total}{sum !== cov.discovered_total ? " ≠ " + sum : ""}</td></tr>
        </tbody>
      </table>
      {cov.scanner_scope && (
        <div>
          <h4 className="font-semibold">{t("cov.scope")}</h4>
          <ul className="mt-2 space-y-1">{cov.scanner_scope.map((s) => (
            <li key={s.engine} className="flex justify-between gap-3"><span className="text-muted">{t(`cov.engine.${s.engine}` as never)}</span>
              <span className="tabular-nums">{s.files} {s.files === 1 ? t("cov.file1") : t("cov.files")}</span></li>))}</ul>
          <p className="mt-2 text-xs text-muted">{t("cov.overlap")}</p>
        </div>
      )}
      {cov.entries && cov.entries.length > 0 && (
        <details open={print}>
          <summary className="cursor-pointer text-teal">{t("cov.details")}</summary>
          <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[520px] text-xs">
            <thead><tr className="text-muted"><th className="py-1 pe-3 text-start font-medium">{t("cov.file")}</th><th className="py-1 text-start font-medium">{t("cov.reason")}</th></tr></thead>
            <tbody>{cov.entries.map((e) => (
              <tr key={e.path} className="border-t border-line align-top">
                <td className="py-1.5 pe-3 font-mono" dir="ltr">{e.path}</td>
                <td className="py-1.5"><span className="text-ink">{t(`cov.class.${e.category}` as never)}</span> — <span className="text-muted">{e.reason_text?.[lang] ?? e.reason}</span></td>
              </tr>))}</tbody>
          </table></div>
        </details>
      )}
    </div>
  );
}
