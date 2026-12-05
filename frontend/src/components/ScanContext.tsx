import { createContext, useContext, type ReactNode } from "react";
import { Navigate, useParams } from "react-router-dom";
import { get } from "../lib/api";
import type { ScanDetail } from "../lib/types";
import { ErrorState, Loading } from "./ui";
import { useAsync } from "./useAsync";

interface Ctx { scan: ScanDetail; reload: () => void; }
const ScanCtx = createContext<Ctx | null>(null);

export function ScanProvider({ children }: { children: ReactNode }) {
  const { id = "" } = useParams();
  const { data, error, loading, reload } = useAsync(() => get<ScanDetail>(`/api/scans/${encodeURIComponent(id)}`), [id]);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorState message={error.message} notFound={error.status === 404} onRetry={reload} />;
  if (!data) return null;
  if (data.status !== "completed") return <Navigate to={`/scan/${id}/progress`} replace />;
  return <ScanCtx.Provider value={{ scan: data, reload }}>{children}</ScanCtx.Provider>;
}

export function useScan() {
  const c = useContext(ScanCtx);
  if (!c) throw new Error("ScanProvider missing");
  return c;
}
