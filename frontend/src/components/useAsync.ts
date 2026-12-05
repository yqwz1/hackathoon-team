import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../lib/api";

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const alive = useRef(true);
  const run = useCallback(() => {
    setLoading(true);
    setError(null);
    fn().then((d) => { if (alive.current) setData(d); })
      .catch((e) => { if (alive.current) setError(e instanceof ApiError ? e : new ApiError(0, String(e))); })
      .finally(() => { if (alive.current) setLoading(false); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { alive.current = true; run(); return () => { alive.current = false; }; }, [run]);
  return { data, error, loading, reload: run, setData };
}
