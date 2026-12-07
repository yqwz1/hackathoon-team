import { FileArchive, Loader2, Lock, Play, ShieldAlert, ShieldCheck, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHead } from "../components/ui";
import { useAsync } from "../components/useAsync";
import { get, post } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { useConfig } from "../components/ConfigContext";
import type { ScanSummary } from "../lib/types";
import { prefetchResults } from "../lib/chunks";
import { useStartDemo } from "./Landing";

interface Demo { id: string; name: string; description: { en: string; ar: string }; files: string[] }

export default function Start() {
  const { t, lang } = useI18n();
  const nav = useNavigate();
  const demos = useAsync(() => get<Demo[]>("/api/demo/projects"), []);
  const { cfg: cs, uploadsEnabled } = useConfig();
  const { start, busy, err } = useStartDemo();
  const [which, setWhich] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [upBusy, setUpBusy] = useState(false);
  const [upErr, setUpErr] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const upload = async () => {
    if (!file) return;
    setUpBusy(true); setUpErr(null);
    const fd = new FormData(); fd.append("file", file);
    try { prefetchResults(); const s = await post<ScanSummary>("/api/scans/upload", fd); nav(`/scan/${s.id}/progress`); }
    catch (e) { setUpErr((e as Error).message); setUpBusy(false); }
  };
  const c = cs.config;

  return (
    <div>
      <PageHead title={uploadsEnabled ? t("start.h") : t("start.h.demo")} />
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <section aria-labelledby="demo-h" className="panel-accent p-6">
          <div className="flex items-center gap-2">
            <h2 id="demo-h" className="h-sec">{t("start.demo.h")}</h2>
            <span className="chip border-cyan/50 text-cyan">{t("common.demo")}</span>
          </div>
          <p className="mt-2 text-muted">{t("start.demo.lead2")}</p>
          <div className="mt-6 flex flex-col gap-4">
            {!demos.data && demos.loading && [0, 1].map((i) => <div key={i} className="h-28 animate-pulse rounded-[6px] border border-line bg-navy/60" />)}
          {(demos.data ?? []).map((d) => (
              <div key={d.id} className="rounded-[6px] border border-line bg-navy/60 p-4 transition-colors hover:border-lavender/40">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span aria-hidden className={`grid h-11 w-11 shrink-0 place-items-center rounded-[6px] border ${d.id === "nakhla-market" ? "border-sev-high/40 text-sev-high" : "border-success/40 text-success"}`}>
                    {d.id === "nakhla-market" ? <ShieldAlert size={20} /> : <ShieldCheck size={20} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium">{d.name}</h3>
                    <p className="mt-1 text-sm text-muted">{d.description[lang]}</p>
                    <p className="mt-2 text-xs text-muted">{d.files.length} {t("start.files")}</p>
                  </div>
                  <button className={d.id === "nakhla-market" ? "btn-primary" : "btn-quiet"} disabled={busy}
                    onClick={() => { setWhich(d.id); start(d.id); }} data-testid={`demo-${d.id}`}>
                    {busy && which === d.id ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Play size={16} aria-hidden />}
                    {t("start.demo.run")}
                  </button>
                </div>
              </div>
            ))}
          </div>
          {err && <p role="alert" className="mt-3 text-sm text-sev-critical">{err}</p>}
        </section>

        <section aria-labelledby="up-h" className="panel p-6">
          <h2 id="up-h" className="h-sec">{t("start.upload.h")}</h2>
          {cs.state === "loading" ? (
            <div role="status" className="mt-4 flex flex-col gap-3" data-testid="upload-loading">
              <span className="sr-only">{t("config.loading")}</span>
              <span className="h-4 w-3/4 animate-pulse rounded bg-raised" /><span className="h-16 w-full animate-pulse rounded-[6px] bg-raised" />
            </div>
          ) : !uploadsEnabled ? (
            <div className="mt-4 flex flex-col gap-2 text-sm text-muted" data-testid="upload-disabled">
              <p className="flex items-start gap-2"><Lock size={16} className="mt-0.5 shrink-0" aria-hidden />{t("start.upload.off")}</p>
              {cs.state === "unavailable" && <p>{t("config.unavailable")}</p>}
              <p className="text-xs">{t("start.upload.selfhost")}</p>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted">{t("start.upload.lead", { m: c?.retention_minutes ?? 60 })}</p>
              <input ref={input} type="file" accept=".zip,application/zip" className="sr-only" id="zip" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              <label htmlFor="zip" className="mt-5 flex cursor-pointer items-center gap-3 rounded-[6px] border border-dashed border-line p-5 text-sm text-muted hover:border-cyan focus-within:border-cyan">
                <FileArchive size={20} aria-hidden />{file ? <span className="text-ink" dir="ltr">{file.name}</span> : t("start.upload.choose")}
              </label>
              <p className="mt-2 text-xs text-muted">{t("start.upload.limits", { mb: c?.limits.max_upload_mb ?? 10, n: c?.limits.max_files ?? 2000 })}</p>
              <button className="btn-primary mt-5" disabled={!file || upBusy} onClick={upload}>
                {upBusy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Upload size={16} aria-hidden />}{t("start.upload.run")}
              </button>
              {upErr && <p role="alert" className="mt-3 text-sm text-sev-critical">{upErr}</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
