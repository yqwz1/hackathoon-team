import { FileCode2, ShieldAlert, Trash2, UserCheck, Wrench } from "lucide-react";
import { Fragment, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useScan } from "../components/ScanContext";
import { CoverageBreakdown } from "../components/CoverageBreakdown";
import { PageHead, ReviewTag, SEV_HEX, SeverityTag, StatusLegend } from "../components/ui";
import { del } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { CountUp, useSpotlight } from "../lib/motion";
import { SEV_ORDER } from "../lib/types";

function Stat({ value, label, accent, icon }: { value: string | number; label: string; accent?: string; icon: ReactNode }) {
  const ref = useSpotlight<HTMLDivElement>();
  return (
    <div ref={ref} className="spot lift panel overflow-hidden p-5">
      <span aria-hidden className="absolute inset-x-0 top-0 h-[2px]" style={{ background: `linear-gradient(90deg, ${accent ?? "#8B5CF6"}, transparent)` }} />
      <div className="flex items-center justify-between gap-3">
        <div className="text-[1.9rem] font-semibold leading-none tabular-nums" dir="ltr">{typeof value === "number" ? <CountUp value={value} duration={1100} /> : value}</div>
        <span aria-hidden className="grid h-9 w-9 place-items-center rounded-[6px] border border-line bg-navy" style={{ color: accent ?? "#A78BFA" }}>{icon}</span>
      </div>
      <div className="meta mt-3">{label}</div>
    </div>
  );
}

export default function Dashboard() {
  const { scan } = useScan();
  const { t, tk, lang } = useI18n();
  const nav = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const f = scan.findings ?? [];
  const cov = scan.coverage!;
  const rem = scan.remediation!;
  const data = SEV_ORDER.filter((s) => s !== "info").map((s) => ({ sev: s, label: t(`sev.${s}` as never), n: scan.by_severity?.[s] ?? 0 }));
  const top = f.filter((x) => !["functional_test_passed", "not_detected_after_fix"].includes(x.remediation_status)).slice(0, 4);
  const fmt = (iso?: string | null) => iso ? new Date(iso).toLocaleString(lang === "ar" ? "ar-SA" : "en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—";
  const remDone = rem.functional_test_passed + rem.not_detected_after_fix;
  const crit = scan.by_severity?.critical ?? 0;

  const remove = async () => {
    if (!window.confirm(t("dash.deleteConfirm"))) return;
    setDeleting(true);
    try { await del(`/api/scans/${scan.id}`); nav("/start", { replace: true }); } catch { setDeleting(false); }
  };

  return (
    <div className="flex flex-col gap-10">
      <PageHead title={scan.project_name} lead={`${t("dash.timestamp")}: ${fmt(scan.completed_at)} · ${t("dash.duration")}: ${((scan.duration_ms ?? 0) / 1000).toFixed(1)}s`}
        actions={<>
          {scan.source === "demo" && <span className="chip self-center border-cyan/50 text-cyan">{t("common.demo")}</span>}
          <button className="btn-ghost" onClick={remove} disabled={deleting}><Trash2 size={16} aria-hidden />{t("dash.delete")}</button>
        </>} />

      <section aria-label={t("dash.h")} className="panel-accent -mt-2 grid gap-6 overflow-hidden p-6 sm:p-7 md:grid-cols-[1fr_auto] md:items-center">
        <span aria-hidden className="pointer-events-none absolute -end-16 -top-24 h-64 w-64 rounded-full bg-violet/15 blur-3xl" />
        <div className="relative max-w-3xl">
          <p className="text-lg leading-8">{f.length
            ? t("dash.summary", { n: f.length, files: cov.files_analyzed, crit, fix: rem.fixable })
            : t("dash.summary0", { files: cov.files_analyzed })}</p>
          {top[0] && <Link to={`/scan/${scan.id}/findings/${top[0].id}`} className="btn-primary mt-5">{t("dash.next", { id: top[0].id })}</Link>}
        </div>
        <div className="relative flex flex-wrap gap-2 md:flex-col md:items-end">
          {(scan.scanners ?? []).map((s) => (
            <span key={s.engine} className={`chip ${s.status === "completed" ? "border-violet/40 text-lavender" : "border-sev-high/40 text-sev-high"}`}>
              <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${s.status === "completed" ? "bg-cyan" : "bg-sev-high"}`} />{tk(`eng.${s.engine}`, s.name)}
            </span>
          ))}
        </div>
      </section>

      <section aria-label={t("dash.h")} className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat value={cov.files_analyzed} label={t("dash.files")} icon={<FileCode2 size={18} />} accent="#A78BFA" />
        <Stat value={f.length} label={t("dash.findings")} accent={f.length ? SEV_HEX.high : undefined} icon={<ShieldAlert size={18} />} />
        <Stat value={rem.fixable} label={t("dash.fixable")} accent="#22D3EE" icon={<Wrench size={18} />} />
        <Stat value={`${scan.reviews?.reviewed ?? 0} / ${f.length}`} label={t("rv.counts", { r: scan.reviews?.reviewed ?? 0, p: scan.reviews?.pending ?? f.length })} accent="#8B5CF6" icon={<UserCheck size={18} />} />
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <section className="panel p-6" aria-labelledby="sev-h">
          <h2 id="sev-h" className="h-sec">{t("dash.bySeverity")}</h2>
          <div className="mt-4 h-56 w-full min-w-0 overflow-hidden" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
                <XAxis type="number" allowDecimals={false} stroke="#9AA6BD" fontSize={12} tickLine={false} axisLine={{ stroke: "#232C47" }} />
                <YAxis type="category" dataKey="label" width={80} stroke="#9AA6BD" fontSize={13} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: "#8B5CF614" }} formatter={(v) => [v as number, t("dash.findings")]} contentStyle={{ background: "#111827", border: "1px solid #8B5CF655", borderRadius: 6 }} labelStyle={{ color: "#F8FAFC" }} itemStyle={{ color: "#F8FAFC" }} />
                <Bar dataKey="n" radius={[0, 3, 3, 0]} barSize={20} isAnimationActive={false} background={{ fill: "#172036" }}>
                  {data.map((d) => <Cell key={d.sev} fill={SEV_HEX[d.sev]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 text-xs text-muted">{t("dash.noScore")}</p>
        </section>

        <section className="panel p-6" aria-labelledby="top-h">
          <h2 id="top-h" className="h-sec">{t("dash.top")}</h2>
          <ul className="mt-4 flex flex-col">
            {top.map((x) => (
              <li key={x.id} className="border-b border-line last:border-0">
                <Link to={`/scan/${scan.id}/findings/${x.id}`} className="flex items-start justify-between gap-3 py-3 hover:text-white">
                  <span className="min-w-0">
                    <span className="block text-sm"><span className="font-mono text-muted">{x.id}</span> {lang === "ar" && x.title_ar ? x.title_ar : x.title}</span>
                    {x.review && <span className="mt-1 block"><ReviewTag review={x.review} /></span>}
                    <span className="block truncate font-mono text-xs text-muted" dir="ltr">{x.file}{x.line ? `:${x.line}` : ""}</span>
                  </span>
                  <SeverityTag sev={x.severity} />
                </Link>
              </li>
            ))}
            {!top.length && <li className="text-sm text-muted">{t("find.none")}</li>}
          </ul>
        </section>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="panel p-6" aria-labelledby="eng-h">
          <h2 id="eng-h" className="h-sec">{t("dash.engines")}</h2>
          <table className="mt-4 w-full text-sm">
            <tbody>
              {(scan.scanners ?? []).map((s) => (
                <tr key={s.engine} className="border-b border-line last:border-0 align-top">
                  <td className="py-3 pe-3">
                    <div>{tk(`eng.${s.engine}`, s.name)}</div>
                    <div className="font-mono text-xs text-muted" dir="ltr">{s.engine}{s.version ? ` ${s.version}` : ""}</div>
                    {s.detail && <div className="mt-1 text-xs text-muted">{lang === "ar" && s.detail_ar ? s.detail_ar : s.detail}</div>}
                  </td>
                  <td className="w-28 py-3 text-end [overflow-wrap:normal]">
                    <span className={`whitespace-nowrap ${s.status === "completed" ? "text-success" : s.status === "skipped" ? "text-muted" : "text-sev-high"}`}>{t(`st.${s.status}` as never)}</span>
                    <div className="whitespace-nowrap text-xs text-muted tabular-nums">{t("dash.findings")}: {s.findings}</div><div className="whitespace-nowrap text-xs text-muted tabular-nums" dir="ltr">{s.duration_ms} ms</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="panel p-6" aria-labelledby="cov-h">
          <h2 id="cov-h" className="h-sec">{t("dash.coverage")}</h2>
          <div className="mt-4"><CoverageBreakdown cov={cov} /></div>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {Object.entries(cov.files_by_language).map(([k, v]) => (<Fragment key={k}><dt className="text-muted">{k}</dt><dd className="tabular-nums">{v}</dd></Fragment>))}
            <dt className="text-muted">{t("dash.deps")}</dt>
            <dd>{t(`cov.${cov.dependency_coverage}` as never)}{lang === "ar" ? "، " : ", "}{t("dash.deps.resolved", { r: cov.dependencies_resolved, t: cov.dependencies_total })}</dd>
          </dl>
          <h3 className="mt-6 text-sm font-semibold">{t("dash.limits")}</h3>
          <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-muted">
            {(lang === "ar" && cov.notes_ar ? cov.notes_ar : cov.notes).map((n, i) => <li key={i}>{n}</li>)}
            <li>{lang === "ar" ? "تحليل ثابت فقط: لم يُشغَّل التطبيق ولم تُختبر قابلية الاستغلال." : "Static analysis only: the application was not run and exploitability was not tested."}</li>
          </ul>
        </section>
      </div>
      <section className="panel p-6" aria-labelledby="ver-h" data-testid="verification-status">
        <h2 id="ver-h" className="h-sec">{t("dash.remediation")}</h2>
        <div className="mt-4 grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold">{t("sr.h")}</h3>
            <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-1 text-sm">
              {(["not_rechecked", "not_detected", "still_detected"] as const).map((k) => (<Fragment key={k}>
                <dt className="text-muted">{t(`sr.${k}`)}</dt><dd className="tabular-nums" data-testid={`sr-${k}`}>{rem.static_recheck?.[k] ?? 0}</dd></Fragment>))}
            </dl>
            <p className="mt-2 text-xs text-muted">{t("sr.note")}</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold">{t("ft.h")}</h3>
            <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-1 text-sm">
              {(["not_run", "passed", "failed", "not_available"] as const).map((k) => (<Fragment key={k}>
                <dt className="text-muted">{t(`ft.${k}`)}</dt><dd className="tabular-nums" data-testid={`ft-${k}`}>{rem.functional_tests?.[k] ?? 0}</dd></Fragment>))}
            </dl>
            <p className="mt-2 text-xs text-muted">{t("ft.lead")}</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted">{t("dash.fixable")}: <span className="tabular-nums text-ink">{rem.fixable}</span> · {t("rs.fix_applied")}: <span className="tabular-nums text-ink">{rem.applied}</span> · <span className="tabular-nums">{remDone}/{rem.fixable}</span></p>
      </section>
      <StatusLegend />
    </div>
  );
}
