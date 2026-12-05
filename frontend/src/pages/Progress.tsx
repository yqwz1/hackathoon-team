import { CheckCircle2, Circle, Loader2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ErrorState, PageHead } from "../components/ui";
import { ApiError, get } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { ScanDetail } from "../lib/types";

const STAGES = ["preparing", "static", "secrets", "dependencies", "normalizing", "mapping", "verifying"] as const;

export default function Progress() {
  const { id = "" } = useParams();
  const { t } = useI18n();
  const nav = useNavigate();
  const [scan, setScan] = useState<ScanDetail | null>(null);
  const [err, setErr] = useState<ApiError | null>(null);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const s = await get<ScanDetail>(`/api/scans/${encodeURIComponent(id)}`);
        if (stop) return;
        setScan(s);
        if (s.status === "completed") { setTimeout(() => !stop && nav(`/scan/${id}`, { replace: true }), 700); return; }
        if (s.status !== "failed") setTimeout(tick, 1000);
      } catch (e) { if (!stop) setErr(e as ApiError); }
    };
    tick();
    return () => { stop = true; };
  }, [id, nav]);

  if (err) return <ErrorState message={err.message} notFound={err.status === 404} />;
  const idx = scan ? (scan.status === "completed" ? STAGES.length : Math.max(0, STAGES.indexOf(scan.stage as never))) : 0;
  const failed = scan?.status === "failed";

  return (
    <div className="max-w-2xl">
      <PageHead title={t("progress.h", { name: scan?.project_name ?? "…" })} />
      <ol className="flex flex-col" aria-live="polite">
        {STAGES.map((s, i) => {
          const done = i < idx; const cur = i === idx && !failed && scan?.status !== "completed";
          return (
            <li key={s} className="flex items-center gap-4 border-s border-line py-3 ps-5" aria-current={cur ? "step" : undefined}>
              <span className="-ms-[1.95rem] bg-navy">
                {done ? <CheckCircle2 size={22} className="text-emerald" aria-hidden /> : cur ? <Loader2 size={22} className="animate-spin text-teal" aria-hidden />
                  : failed && i === idx ? <XCircle size={22} className="text-sev-critical" aria-hidden /> : <Circle size={22} className="text-line" aria-hidden />}
              </span>
              <span className={done ? "text-ink" : cur ? "font-medium text-ink" : "text-muted"}>{t(`progress.${s}` as never)}</span>
            </li>
          );
        })}
      </ol>
      {failed && (<div className="mt-6"><ErrorState message={scan?.error || t("progress.failed")} /></div>)}
      {scan?.status === "completed" && <Link to={`/scan/${id}`} className="btn-primary mt-6">{t("progress.open")}</Link>}
    </div>
  );
}
