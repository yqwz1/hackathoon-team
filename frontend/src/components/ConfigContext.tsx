import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { get } from "../lib/api";
import type { PublicConfig } from "../lib/types";

/** Server capabilities, loaded once. Until confirmed, the UI behaves as if uploads are disabled (secure default). */
export type ConfigState =
  | { state: "loading"; config: null }
  | { state: "ready"; config: PublicConfig }
  | { state: "unavailable"; config: null };

interface Ctx { cfg: ConfigState; uploadsEnabled: boolean; aiActive: boolean; retry: () => void }
const C = createContext<Ctx | null>(null);

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [cfg, setCfg] = useState<ConfigState>({ state: "loading", config: null });
  const load = useCallback(() => {
    setCfg({ state: "loading", config: null });
    let tries = 0;
    const attempt = () => get<PublicConfig>("/api/config")
      .then((c) => setCfg({ state: "ready", config: c }))
      .catch(() => { if (++tries < 3) setTimeout(attempt, 1500 * tries); else setCfg({ state: "unavailable", config: null }); });
    attempt();
  }, []);
  useEffect(load, [load]);
  const uploadsEnabled = cfg.state === "ready" && cfg.config.uploads_enabled === true;
  const aiActive = cfg.state === "ready" && cfg.config.ai_available === true;
  return <C.Provider value={{ cfg, uploadsEnabled, aiActive, retry: load }}>{children}</C.Provider>;
}

export function useConfig() {
  const c = useContext(C);
  if (!c) throw new Error("ConfigProvider missing");
  return c;
}
