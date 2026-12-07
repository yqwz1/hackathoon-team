import { Background, Controls, MarkerType, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ArrowDownUp, Network, Search, Table2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useScan } from "../components/ScanContext";
import { ErrorState, Loading, PageHead, SEV_HEX, SeverityTag } from "../components/ui";
import { useAsync } from "../components/useAsync";
import { get } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { SEV_ORDER, type ArchEdge, type ArchNode } from "../lib/types";

type SortKey = "path" | "kind" | "rel" | "findings" | "sev";

/** Accessible alternative to the graph. Uses exactly the same nodes and edges; nothing is added or inferred here. */
function ArchTable({ nodes, edges, scanId, onSelect, selected }: { nodes: ArchNode[]; edges: ArchEdge[]; scanId: string; onSelect: (id: string) => void; selected: string | null }) {
  const { t, lang } = useI18n();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "findings", dir: -1 });
  const label = (id: string) => nodes.find((n) => n.id === id)?.label ?? id;
  const rows = useMemo(() => nodes.map((n) => {
    const rel = edges.filter((e) => e.source === n.id || e.target === n.id);
    return { n, rel, confirmed: rel.filter((e) => e.confirmed).length, inferred: rel.filter((e) => !e.confirmed).length };
  }), [nodes, edges]);
  const sevRank = (s: ArchNode["max_severity"]) => s ? SEV_ORDER.indexOf(s) : 99;
  const list = rows
    .filter((r) => (kind === "all" || r.n.kind === kind) && (!q || `${r.n.path} ${r.n.label}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => {
      const v = sort.k === "path" ? a.n.path.localeCompare(b.n.path) : sort.k === "kind" ? a.n.kind.localeCompare(b.n.kind)
        : sort.k === "rel" ? a.rel.length - b.rel.length : sort.k === "findings" ? a.n.findings.length - b.n.findings.length
        : sevRank(b.n.max_severity) - sevRank(a.n.max_severity);
      return (v || a.n.path.localeCompare(b.n.path)) * sort.dir;
    });
  const kinds = LANES_ORDER.filter((k) => nodes.some((n) => n.kind === k));
  const H = ({ k, children }: { k: SortKey; children: string }) => (
    <th scope="col" className="px-3 py-2 text-start font-medium" aria-sort={sort.k === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button className="inline-flex items-center gap-1 hover:text-ink" onClick={() => setSort({ k, dir: sort.k === k ? (sort.dir === 1 ? -1 : 1) : 1 })}>
        {children}<ArrowDownUp size={12} aria-hidden /></button></th>);
  return (
    <div className="min-w-0" data-testid="arch-table">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[14rem] flex-1"><span className="sr-only">{t("map.search")}</span>
          <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input className="field w-full ps-9" value={q} onChange={(e) => setQ(e.target.value.slice(0, 80))} placeholder={t("map.search")} /></label>
        <select className="field" value={kind} onChange={(e) => setKind(e.target.value)} aria-label={t("map.col.type")}>
          <option value="all">{t("map.allKinds")}</option>
          {kinds.map((k) => <option key={k} value={k}>{KIND_LABEL[k]?.[lang] ?? k}</option>)}
        </select>
      </div>
      <p role="status" className="mb-2 text-sm tabular-nums">{t("map.showing", { n: list.length, total: nodes.length })}</p>
      <div className="overflow-x-auto rounded-[6px] border border-line">
        <table className="w-full min-w-[860px] text-sm">
          <caption className="sr-only">{t("map.h")}</caption>
          <thead className="bg-surface text-muted"><tr>
            <H k="path">{t("map.col.component")}</H><H k="kind">{t("map.col.type")}</H><H k="rel">{t("map.col.rel")}</H>
            <H k="findings">{t("map.col.findings")}</H><H k="sev">{t("map.col.highest")}</H>
            <th scope="col" className="px-3 py-2 text-start font-medium">{t("map.col.links")}</th>
          </tr></thead>
          <tbody>{list.map(({ n, rel, confirmed, inferred }) => (
            <tr key={n.id} className={`border-t border-line align-top ${selected === n.id ? "bg-raised/60" : "hover:bg-surface/60"}`}>
              <td className="px-3 py-2"><button className="text-start font-mono text-xs hover:text-lavender" dir="ltr" onClick={() => onSelect(n.id)}>{n.path}</button></td>
              <td className="px-3 py-2">{KIND_LABEL[n.kind]?.[lang] ?? n.kind}</td>
              <td className="px-3 py-2 text-xs text-muted">{rel.length === 0 ? "—" : (
                <ul className="space-y-0.5" dir="ltr">{rel.slice(0, 4).map((e) => <li key={e.id} className="font-mono">{e.source === n.id ? "→" : "←"} {label(e.source === n.id ? e.target : e.source)}{e.confirmed ? "" : " ┄"}</li>)}
                  {rel.length > 4 && <li>+{rel.length - 4}</li>}</ul>)}</td>
              <td className="px-3 py-2 tabular-nums">{n.findings.length ? <Link className="link" to={`/scan/${scanId}/findings?q=${encodeURIComponent(n.path)}`}>{n.findings.length}</Link> : 0}</td>
              <td className="px-3 py-2">{n.max_severity ? <SeverityTag sev={n.max_severity} /> : <span className="text-muted">{t("map.noneSev")}</span>}</td>
              <td className="px-3 py-2 tabular-nums">{confirmed} / {inferred}</td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}

const LANES_ORDER = ["frontend", "api", "server", "auth", "module", "config", "database", "dependencies"];
const KIND_LABEL: Record<string, { en: string; ar: string }> = {
  frontend: { en: "Front-end", ar: "الواجهة" }, api: { en: "API routes", ar: "مسارات API" }, server: { en: "Server", ar: "الخادم" },
  auth: { en: "Authentication", ar: "المصادقة" }, module: { en: "Modules", ar: "وحدات" }, config: { en: "Configuration", ar: "الإعدادات" },
  database: { en: "Database", ar: "قاعدة البيانات" }, dependencies: { en: "Dependencies", ar: "المكتبات" },
};

export default function ArchitectureMap() {
  const { scan } = useScan();
  const { t, lang } = useI18n();
  const { data, error, loading, reload } = useAsync(() => get<{ nodes: ArchNode[]; edges: ArchEdge[]; method: string; method_ar?: string; truncated: boolean }>(`/api/scans/${scan.id}/architecture`), [scan.id]);
  const [sel, setSel] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "table" ? "table" : "graph";
  const setView = (v: "graph" | "table") => { const p = new URLSearchParams(); if (v === "table") p.set("view", "table"); setParams(p); };

  const { nodes, edges } = useMemo(() => {
    if (!data) return { nodes: [] as Node[], edges: [] as Edge[] };
    const lanes = LANES_ORDER.filter((k) => data.nodes.some((n) => n.kind === k));
    const colIdx: Record<string, number> = {};
    const LANE_H = 64, X0 = 150, W = 200;
    const nodes: Node[] = data.nodes.map((n) => {
      const r = lanes.indexOf(n.kind); const c = (colIdx[n.kind] = (colIdx[n.kind] ?? -1) + 1);
      const color = n.max_severity ? SEV_HEX[n.max_severity] : "#2C3656";
      return {
        id: n.id, position: { x: X0 + c * W, y: r * LANE_H }, data: { label: `${n.label}${n.findings.length ? `  •  ${n.findings.length}` : ""}` },
        ariaLabel: `${n.path}, ${n.findings.length} findings`,
        style: { background: "#111827", color: "#F8FAFC", border: `1.5px solid ${sel === n.id ? "#A78BFA" : color}`, borderRadius: 6,
                 fontSize: 12, fontFamily: '"JetBrains Mono", ui-monospace, monospace', width: 180, padding: 8, boxShadow: sel === n.id ? "0 0 0 3px #8B5CF655" : "none" },
      };
    });
    const headers: Node[] = lanes.map((k, i) => ({ id: `h-${k}`, position: { x: 0, y: i * LANE_H + 8 }, data: { label: KIND_LABEL[k]?.[lang] ?? k },
      selectable: false, draggable: false, connectable: false,
      style: { background: "transparent", border: "none", color: "#94A3B8", fontSize: 13, width: 130, padding: 0, textAlign: "start" as const } }));
    const edges: Edge[] = data.edges.map((e) => ({
      id: e.id, source: e.source, target: e.target, animated: false,
      style: { stroke: e.type === "inferred" ? "#E4C265" : e.type === "dependency" ? "#3A4566" : "#22D3EE", strokeDasharray: e.confirmed ? undefined : "6 4", strokeWidth: 1.4 },
      markerEnd: { type: MarkerType.ArrowClosed, color: e.type === "inferred" ? "#E4C265" : "#22D3EE", width: 14, height: 14 },
      hidden: e.type === "dependency" && !!sel && e.source !== sel && e.target !== sel,
    }));
    return { nodes: [...headers, ...nodes], edges };
  }, [data, sel, lang]);

  if (error) return <ErrorState message={error.message} onRetry={reload} />;
  if (!data) return loading ? <Loading /> : null;
  const node = data.nodes.find((n) => n.id === sel);
  const related = data.edges.filter((e) => sel && (e.source === sel || e.target === sel));
  const findings = (scan.findings ?? []).filter((f) => node?.findings.includes(f.id));

  return (
    <div>
      <PageHead title={t("map.h")} lead={t("map.lead")} actions={
        <div role="group" aria-label={t("map.h")} className="flex rounded-[6px] border border-line p-0.5 text-sm">
          <button aria-pressed={view === "graph"} onClick={() => setView("graph")} className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 ${view === "graph" ? "bg-raised text-ink" : "text-muted"}`}><Network size={15} aria-hidden />{t("map.view.graph")}</button>
          <button aria-pressed={view === "table"} onClick={() => setView("table")} className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 ${view === "table" ? "bg-raised text-ink" : "text-muted"}`} data-testid="view-table"><Table2 size={15} aria-hidden />{t("map.view.table")}</button>
        </div>} />
      <div className="mb-3 flex flex-wrap gap-5 text-xs text-muted">
        <span className="flex items-center gap-2"><span className="h-0.5 w-6 bg-cyan" aria-hidden />{t("map.confirmed")}</span>
        <span className="flex items-center gap-2"><span className="h-0 w-6 border-t-2 border-dashed border-sev-medium" aria-hidden />{t("map.inferred")}</span>
        <span className="flex items-center gap-2"><span className="h-0.5 w-6 bg-slate-700" aria-hidden />{t("map.dependency")}</span>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        {view === "table" ? <ArchTable nodes={data.nodes} edges={data.edges} scanId={scan.id} onSelect={setSel} selected={sel} /> :
        <div className="panel-accent h-[540px] overflow-hidden" dir="ltr" style={{ background: "linear-gradient(#090D18,#090D18) padding-box, linear-gradient(135deg, rgba(167,139,250,.6), rgba(139,92,246,.25) 45%, rgba(34,211,238,.5)) border-box" }}>
          <ReactFlow nodes={nodes} edges={edges} fitView fitViewOptions={{ padding: 0.08 }} minZoom={0.3}
            onNodeClick={(_, n) => !n.id.startsWith("h-") && setSel(n.id)} onPaneClick={() => setSel(null)} nodesConnectable={false}>
            <Background color="#2C3656" gap={22} size={1.2} />
            <Controls position="top-right" showInteractive={false} />
          </ReactFlow>
        </div>}
        <aside className="panel p-5 text-sm" aria-live="polite">
          {!node ? <p className="text-muted">{t("map.select")}</p> : (
            <div className="flex flex-col gap-4">
              <div><h2 className="break-all font-mono text-sm" dir="ltr">{node.path}</h2><p className="mt-1 text-muted">{KIND_LABEL[node.kind]?.[lang]}</p></div>
              <div><h3 className="font-semibold">{t("map.why")}</h3><p className="mt-1 text-muted">{lang === "ar" && node.evidence_ar ? node.evidence_ar : node.evidence}</p></div>
              <div><h3 className="font-semibold">{t("map.findings")}</h3>
                {findings.length ? <ul className="mt-2 flex flex-col gap-2">{findings.map((f) => (
                  <li key={f.id}><Link className="flex items-start justify-between gap-2 hover:text-lavender" to={`/scan/${scan.id}/findings/${f.id}`}>
                    <span><span className="font-mono text-muted">{f.id}</span> {lang === "ar" && f.title_ar ? f.title_ar : f.title}</span><SeverityTag sev={f.severity} /></Link></li>))}</ul>
                  : <p className="mt-1 text-muted">{t("map.none")}</p>}
              </div>
              {related.length > 0 && <ul className="flex flex-col gap-1 border-t border-line pt-3 text-xs text-muted">
                {related.map((e) => <li key={e.id} dir="ltr" className="font-mono">{e.confirmed ? "—" : "┄"} {e.source === sel ? e.target : e.source}: {lang === "ar" && e.evidence_ar ? e.evidence_ar : e.evidence}</li>)}</ul>}
            </div>
          )}
        </aside>
      </div>
      <p className="mt-3 text-xs text-muted">{lang === "ar" && data.method_ar ? data.method_ar : data.method}{data.truncated ? (lang === "ar" ? " (مقتطع)" : " (truncated)") : ""}</p>
    </div>
  );
}
