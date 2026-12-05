import { Background, Controls, MarkerType, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useScan } from "../components/ScanContext";
import { ErrorState, Loading, PageHead, SEV_HEX, SeverityTag } from "../components/ui";
import { useAsync } from "../components/useAsync";
import { get } from "../lib/api";
import { useI18n } from "../lib/i18n";
import type { ArchEdge, ArchNode } from "../lib/types";

const LANES_ORDER = ["frontend", "api", "server", "auth", "module", "config", "database", "dependencies"];
const KIND_LABEL: Record<string, { en: string; ar: string }> = {
  frontend: { en: "Front-end", ar: "الواجهة" }, api: { en: "API routes", ar: "مسارات API" }, server: { en: "Server", ar: "الخادم" },
  auth: { en: "Authentication", ar: "المصادقة" }, module: { en: "Modules", ar: "وحدات" }, config: { en: "Configuration", ar: "الإعدادات" },
  database: { en: "Database", ar: "قاعدة البيانات" }, dependencies: { en: "Dependencies", ar: "المكتبات" },
};

export default function ArchitectureMap() {
  const { scan } = useScan();
  const { t, lang } = useI18n();
  const { data, error, loading, reload } = useAsync(() => get<{ nodes: ArchNode[]; edges: ArchEdge[]; method: string; truncated: boolean }>(`/api/scans/${scan.id}/architecture`), [scan.id]);
  const [sel, setSel] = useState<string | null>(null);

  const { nodes, edges } = useMemo(() => {
    if (!data) return { nodes: [] as Node[], edges: [] as Edge[] };
    const lanes = LANES_ORDER.filter((k) => data.nodes.some((n) => n.kind === k));
    const colIdx: Record<string, number> = {};
    const LANE_H = 64, X0 = 150, W = 200;
    const nodes: Node[] = data.nodes.map((n) => {
      const r = lanes.indexOf(n.kind); const c = (colIdx[n.kind] = (colIdx[n.kind] ?? -1) + 1);
      const color = n.max_severity ? SEV_HEX[n.max_severity] : "#1E2E45";
      return {
        id: n.id, position: { x: X0 + c * W, y: r * LANE_H }, data: { label: `${n.label}${n.findings.length ? `  •  ${n.findings.length}` : ""}` },
        ariaLabel: `${n.path}, ${n.findings.length} findings`,
        style: { background: "#111E30", color: "#F1F5F9", border: `1.5px solid ${sel === n.id ? "#31D9AD" : color}`, borderRadius: 8,
                 fontSize: 12, fontFamily: '"IBM Plex Mono", monospace', width: 180, padding: 8, boxShadow: sel === n.id ? "0 0 0 3px #31D9AD33" : "none" },
      };
    });
    const headers: Node[] = lanes.map((k, i) => ({ id: `h-${k}`, position: { x: 0, y: i * LANE_H + 8 }, data: { label: KIND_LABEL[k]?.[lang] ?? k },
      selectable: false, draggable: false, connectable: false,
      style: { background: "transparent", border: "none", color: "#94A3B8", fontSize: 13, width: 130, padding: 0, textAlign: "start" as const } }));
    const edges: Edge[] = data.edges.map((e) => ({
      id: e.id, source: e.source, target: e.target, animated: false,
      style: { stroke: e.type === "inferred" ? "#E4C265" : e.type === "dependency" ? "#334155" : "#0EA5A5", strokeDasharray: e.confirmed ? undefined : "6 4", strokeWidth: 1.4 },
      markerEnd: { type: MarkerType.ArrowClosed, color: e.type === "inferred" ? "#E4C265" : "#0EA5A5", width: 14, height: 14 },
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
      <PageHead title={t("map.h")} lead={t("map.lead")} />
      <div className="mb-3 flex flex-wrap gap-5 text-xs text-muted">
        <span className="flex items-center gap-2"><span className="h-0.5 w-6 bg-teal" aria-hidden />{t("map.confirmed")}</span>
        <span className="flex items-center gap-2"><span className="h-0 w-6 border-t-2 border-dashed border-sev-medium" aria-hidden />{t("map.inferred")}</span>
        <span className="flex items-center gap-2"><span className="h-0.5 w-6 bg-slate-700" aria-hidden />{t("map.dependency")}</span>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="h-[520px] overflow-hidden rounded-[10px] border border-line bg-navy" dir="ltr">
          <ReactFlow nodes={nodes} edges={edges} fitView fitViewOptions={{ padding: 0.08 }} minZoom={0.3}
            onNodeClick={(_, n) => !n.id.startsWith("h-") && setSel(n.id)} onPaneClick={() => setSel(null)} nodesConnectable={false}>
            <Background color="#1E2E45" gap={24} />
            <Controls position="top-right" showInteractive={false} />
          </ReactFlow>
        </div>
        <aside className="panel p-5 text-sm" aria-live="polite">
          {!node ? <p className="text-muted">{t("map.select")}</p> : (
            <div className="flex flex-col gap-4">
              <div><h2 className="break-all font-mono text-sm" dir="ltr">{node.path}</h2><p className="mt-1 text-muted">{KIND_LABEL[node.kind]?.[lang]}</p></div>
              <div><h3 className="font-semibold">{t("map.why")}</h3><p className="mt-1 text-muted">{node.evidence}</p></div>
              <div><h3 className="font-semibold">{t("map.findings")}</h3>
                {findings.length ? <ul className="mt-2 flex flex-col gap-2">{findings.map((f) => (
                  <li key={f.id}><Link className="flex items-start justify-between gap-2 hover:text-emerald" to={`/scan/${scan.id}/findings/${f.id}`}>
                    <span><span className="font-mono text-muted">{f.id}</span> {lang === "ar" && f.title_ar ? f.title_ar : f.title}</span><SeverityTag sev={f.severity} /></Link></li>))}</ul>
                  : <p className="mt-1 text-muted">{t("map.none")}</p>}
              </div>
              {related.length > 0 && <ul className="flex flex-col gap-1 border-t border-line pt-3 text-xs text-muted">
                {related.map((e) => <li key={e.id} dir="ltr" className="font-mono">{e.confirmed ? "—" : "┄"} {e.source === sel ? e.target : e.source}: {e.evidence}</li>)}</ul>}
            </div>
          )}
        </aside>
      </div>
      <p className="mt-3 text-xs text-muted">{data.method}{data.truncated ? " (truncated)" : ""}</p>
    </div>
  );
}
