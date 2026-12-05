// API client. A random anonymous session token (issued by the server) scopes all scans to this browser tab.
const KEY = "manaa.session";

function readToken(): string | null {
  try { return sessionStorage.getItem(KEY); } catch { return memToken; }
}
function writeToken(t: string) {
  memToken = t;
  try { sessionStorage.setItem(KEY, t); } catch { /* storage unavailable: keep in memory */ }
}
let memToken: string | null = null;
let pending: Promise<string> | null = null;

async function ensureSession(force = false): Promise<string> {
  const existing = readToken();
  if (existing && !force) return existing;
  if (!pending) {
    pending = fetch("/api/session", { method: "POST" })
      .then(async (r) => {
        if (!r.ok) throw new ApiError(r.status, "Could not start a session.");
        const t = (await r.json()).token as string;
        writeToken(t);
        return t;
      })
      .finally(() => { pending = null; });
  }
  return pending;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const token = await ensureSession();
  const headers = new Headers(init.headers);
  headers.set("X-Session-Token", token);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  let r: Response;
  try {
    r = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError(0, "The MANA'A server could not be reached. Check your connection and try again.");
  }
  if (r.status === 401 && retry) {
    await ensureSession(true);
    return api<T>(path, init, false);
  }
  if (!r.ok) {
    let msg = `Request failed (${r.status}).`;
    try { const j = await r.json(); if (typeof j.detail === "string") msg = j.detail; } catch { /* non-JSON */ }
    throw new ApiError(r.status, msg);
  }
  const ct = r.headers.get("content-type") || "";
  return (ct.includes("application/json") ? r.json() : r.text()) as Promise<T>;
}

export const get = <T,>(p: string) => api<T>(p);
export const post = <T,>(p: string, body?: unknown) =>
  api<T>(p, { method: "POST", body: body instanceof FormData ? body : JSON.stringify(body ?? {}) });
export const del = <T,>(p: string) => api<T>(p, { method: "DELETE" });
