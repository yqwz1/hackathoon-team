import { AlertTriangle, CheckCircle2, Circle, Loader2, RefreshCw, XCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ErrorState, PageHead } from "../components/ui";
import { ScanVisual } from "../components/ScanVisual";
import { api, ApiError } from "../lib/api";
import { prefetchResults } from "../lib/chunks";
import { useI18n } from "../lib/i18n";
import type { ScanSummary } from "../lib/types";

const ALL_STAGES = ["preparing", "static", "secrets", "dependencies", "normalizing", "mapping", "verifying"] as const;
const POLL_MS = 1500;
const REQUEST_TIMEOUT_MS = 15000;
const MAX_BACKOFF_MS = 10000;
const SLOW_NAV_MS = 6000;

interface Cached { scan: ScanSummary; at: number }
const cacheKey = (id: string) => `manaa.progress.${id}`;
function readCache(id: string): Cached | null {
  try { const v = sessionStorage.getItem(cacheKey(id)); return v ? JSON.parse(v) as Cached : null; } catch { return null; }
}
function writeCache(id: string, c: Cached) { try { sessionStorage.setItem(cacheKey(id), JSON.stringify(c)); } catch { /* storage unavailable */ } }

export default function Progress() {
  const { id = "" } = useParams();
  const { t, lang } = useI18n();
  const nav = useNavigate();
  const loc = useLocation();
  const reused = (loc.state as { reused?: boolean } | null)?.reused;
  const cached = readCache(id);
  const [scan, setScan] = useState<ScanSummary | null>(cached?.scan ?? null);
  const [lastOk, setLastOk] = useState<number | null>(cached?.at ?? null);
  const [failures, setFailures] = useState(0);
  const [fatal, setFatal] = useState<ApiError | null>(null);
  const [navAt, setNavAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const pollRef = useRef<() => void>(() => undefined);

  // Download the results page code now, so finishing the scan is not followed by a long invisible wait.
  useEffect(() => { prefetchResults(); }, []);
  useEffect(() => { const h = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(h); }, []);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ctrl: AbortController | null = null;
    let fails = 0;
    const schedule = (ms: number) => { clearTimeout(timer); if (!stopped) timer = setTimeout(poll, ms); };
    const poll = async () => {
      clearTimeout(timer);
      ctrl?.abort();
      ctrl = new AbortController();
      const killer = setTimeout(() => ctrl?.abort(), REQUEST_TIMEOUT_MS);
      try {
        const s = await api<ScanSummary>(`/api/scans/${encodeURIComponent(id)}`, { signal: ctrl.signal });
        if (stopped) return;
        fails = 0; setFailures(0);
        const at = Date.now();
        setScan(s); setLastOk(at); writeCache(id, { scan: { ...s, ...{ findings: undefined } } as ScanSummary, at });
        if (s.status === "completed") { setNavAt(Date.now()); nav(`/scan/${id}`, { replace: true }); return; }
        if (s.status === "failed") return;
        schedule(POLL_MS);
      } catch (e) {
        if (stopped) return;
        const err = e as ApiError;
        if (err.status === 404) { setFatal(err); return; }
        fails += 1; setFailures(fails);                      // network error, timeout, 429/5xx: keep trying with backoff
        schedule(Math.min(POLL_MS * 2 ** fails, MAX_BACKOFF_MS));
      } finally { clearTimeout(killer); }
    };
    pollRef.current = () => { fails = 0; poll(); };
    const onVisible = () => { if (document.visibilityState === "visible") poll(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    poll();
    return () => {
      stopped = true; clearTimeout(timer); ctrl?.abort();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, [id, nav]);

  const checkNow = useCallback(() => pollRef.current(), []);

  if (fatal) return <ErrorState message={fatal.message} notFound />;
  const completed = scan?.status === "completed";
  const failed = scan?.status === "failed";
  const stages = ALL_STAGES.filter((s) => s !== "verifying" || scan?.source !== "upload");
  const idx = !scan ? -1 : completed || scan.stage === "done" ? stages.length : stages.indexOf(scan.stage as never);
  const fmtTime = (ms: number) => new Date(ms).toLocaleTimeString(lang === "ar" ? "ar-SA" : "en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  // Elapsed time comes from the server's own clock (created_at vs server_time) plus local time since that update.
  const serverElapsed = scan?.server_time ? (Date.parse(scan.server_time) - Date.parse(scan.created_at)) / 1000 : null;
  const elapsed = serverElapsed !== null && lastOk ? Math.max(0, Math.round(serverElapsed + (completed || failed ? 0 : (now - lastOk) / 1000))) : null;
  const silentFor = lastOk ? Math.round((now - lastOk) / 1000) : 0;
  const slowNav = completed && navAt !== null && now - navAt > SLOW_NAV_MS;
  const title = failed ? t("progress.hFailed") : completed ? t("progress.hDone") : t("progress.h", { name: scan?.project_name ?? "…" });

  return (
    <div className="max-w-5xl">
      <PageHead title={title} lead={scan ? scan.project_name : undefined} />
      {reused && <p className="mb-5 rounded-[6px] border border-cyan/40 bg-cyan-soft p-3 text-sm">{t("progress.reused")}</p>}
      <div className="grid items-start gap-8 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <div className="panel-accent grid place-items-center p-6">
        <ScanVisual total={stages.length} done={Math.max(idx, 0)} running={!!scan && scan.stage !== "queued" && !completed && !failed} failed={failed} completed={completed} />
      </div>
      <div className="panel p-5 sm:p-6">
      <ol className="flex flex-col" aria-live="polite" aria-busy={!completed && !failed}>
        {!scan || scan.stage === "queued" ? (
          <li className="flex items-center gap-3 py-3 text-muted"><Loader2 size={20} className="animate-spin text-cyan" aria-hidden />{t("progress.queued")}</li>
        ) : stages.map((s, i) => {
          const done = i < idx; const cur = i === idx && !failed && !completed;
          return (
            <li key={s} className="flex items-center gap-4 border-s border-line py-3 ps-5" aria-current={cur ? "step" : undefined}>
              <span className="-ms-[1.95rem] bg-surface">
                {done ? <CheckCircle2 size={22} className="text-success" aria-hidden /> : cur ? <Loader2 size={22} className="animate-spin text-cyan" aria-hidden />
                  : failed && i === idx ? <XCircle size={22} className="text-sev-critical" aria-hidden /> : <Circle size={22} className="text-line" aria-hidden />}
              </span>
              <span className={done ? "text-ink" : cur ? "font-medium text-cyan" : "text-muted"}>{t(`progress.${s}` as never)}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted" aria-live="off">
        {elapsed !== null && <span className="tabular-nums">{t("progress.elapsed", { s: elapsed })}</span>}
        {lastOk && <span>{t("progress.lastUpdate", { t: fmtTime(lastOk) })}</span>}
      </div>
      <p className="mt-1 text-xs text-muted">{t("progress.noPercent")}</p>
      </div>
      </div>

      {failures > 0 && !completed && (
        <div role="status" className="mt-5 flex flex-wrap items-center gap-3 rounded-[6px] border border-sev-high/40 bg-sev-high/5 p-3 text-sm">
          <AlertTriangle size={16} className="shrink-0 text-sev-high" aria-hidden />
          <span className="flex-1">{t("progress.retrying", { n: failures })}</span>
          <button className="btn-quiet py-1.5" onClick={checkNow}><RefreshCw size={14} aria-hidden />{t("progress.checkNow")}</button>
        </div>
      )}
      {failures === 0 && !completed && !failed && silentFor > 20 && (
        <p role="status" className="mt-5 text-sm text-muted">{t("progress.stalled", { s: silentFor })}</p>
      )}
      {failed && <div className="mt-6"><ErrorState message={scan?.error || t("progress.failed")} /></div>}
      {completed && (
        <div className="mt-6 flex flex-col gap-3">
          {slowNav && <p role="status" className="text-sm text-muted">{t("progress.slow")}</p>}
          <Link to={`/scan/${id}`} className="btn-primary w-fit" data-testid="open-results">{t("progress.open")}</Link>
        </div>
      )}
    </div>
  );
}
