"""Production smoke + API verification for a deployed MANA'A instance.

Usage: python e2e/verify_production.py https://<host>
Wakes a sleeping free-tier container, then checks health, security headers,
disabled uploads, session isolation, and a full demo scan with every scanner
(Semgrep, RLS check, Gitleaks + detect-secrets, OSV live). Prints JSON evidence.
Exit code 0 only if every check passes.
"""
import json
import sys
import time

import httpx

BASE = sys.argv[1].rstrip("/")
results: list[dict] = []


def check(name: str, ok: bool, detail="") -> None:
    results.append({"check": name, "ok": bool(ok), "detail": detail})
    print(("PASS " if ok else "FAIL ") + name + (f" -- {detail}" if detail else ""), flush=True)


c = httpx.Client(timeout=60, follow_redirects=False, headers={"User-Agent": "manaa-prod-verify/1.0"})

# 1. wake (SnapDeploy free tier sleeps after inactivity, shows an HTML wake page)
health = None
t0 = time.time()
while time.time() - t0 < 300:
    try:
        r = c.get(BASE + "/api/health")
        if r.status_code == 200 and r.headers.get("content-type", "").startswith("application/json"):
            health = r.json()
            break
    except httpx.HTTPError:
        pass
    time.sleep(10)
check("container awake, /api/health returns JSON", health is not None, f"after {time.time() - t0:.0f}s")
if health is None:
    sys.exit(1)
print(json.dumps(health, indent=2))
check("health status ok", health.get("status") == "ok")
check("public uploads disabled", health.get("uploads_enabled") is False)
eng = health.get("engines", {})
check("gitleaks binary present", eng.get("gitleaks") is True)
check("detect-secrets present", eng.get("detect_secrets") is True)
check("semgrep present", bool(eng.get("semgrep")), str(eng.get("semgrep")))
check("OSV enabled", eng.get("osv_enabled") is True)

# 2. security headers on the SPA
r = c.get(BASE + "/")
h = {k.lower(): v for k, v in r.headers.items()}
check("SPA served", r.status_code == 200 and "<div id=\"root\"" in r.text)
for hdr in ("content-security-policy", "x-content-type-options", "x-frame-options", "referrer-policy"):
    check(f"header {hdr}", hdr in h, h.get(hdr, "")[:80])
check("no server version header", "uvicorn" not in h.get("server", "").lower(), h.get("server", ""))

# 3. auth + uploads
check("scan list requires session", c.get(BASE + "/api/scans").status_code == 401)
tok = c.post(BASE + "/api/session").json()["token"]
S = {"X-Session-Token": tok}
up = c.post(BASE + "/api/scans/upload", headers=S, files={"file": ("x.zip", b"PK\x05\x06" + b"\0" * 18, "application/zip")})
check("upload refused while PUBLIC_UPLOADS_ENABLED=false", up.status_code in (403, 404, 405), str(up.status_code))
check("docs/openapi not exposed", c.get(BASE + "/openapi.json").headers.get("content-type", "").startswith("application/json") is False)

# 4. full demo scan
demos = c.get(BASE + "/api/demo/projects").json()
check("demo projects listed", len(demos) >= 1, ", ".join(d["id"] for d in demos))
sc = c.post(BASE + f"/api/scans/demo/{demos[0]['id']}", headers=S)
check("demo scan started", sc.status_code == 200, str(sc.status_code))
sid = sc.json()["id"]
t1 = time.time()
detail = {}
while time.time() - t1 < 300:
    detail = c.get(BASE + f"/api/scans/{sid}", headers=S).json()
    if detail.get("status") in ("completed", "failed"):
        break
    time.sleep(3)
dur = time.time() - t1
check("demo scan completed", detail.get("status") == "completed", f"{dur:.1f}s wall, server {detail.get('duration_ms')} ms")
scanners = {s["engine"]: s for s in detail.get("scanners", [])}
for s in scanners.values():
    print(f"   scanner {s['name']}: {s['status']} {s.get('version') or ''} findings={s.get('findings', '')} {s.get('detail') or ''}")
check("all scanners completed", scanners and all(s["status"] == "completed" for s in scanners.values()),
      ", ".join(f"{k}={v['status']}" for k, v in scanners.items()))
check("findings produced", len(detail.get("findings", [])) > 0, str(detail.get("by_severity")))
check("secrets are redacted", all("AKIA" not in json.dumps(f.get("snippet", "")) for f in detail.get("findings", [])))

# 5. session isolation
tok2 = c.post(BASE + "/api/session").json()["token"]
check("other session cannot read scan", c.get(BASE + f"/api/scans/{sid}", headers={"X-Session-Token": tok2}).status_code in (403, 404))

# 6. report + architecture + assistant fallback
rep = c.get(BASE + f"/api/scans/{sid}/report", headers=S)
check("security passport report", rep.status_code == 200, rep.headers.get("content-type", ""))
check("architecture map", c.get(BASE + f"/api/scans/{sid}/architecture", headers=S).status_code == 200)
fid = detail["findings"][0]["id"]
a = c.post(BASE + f"/api/scans/{sid}/assistant", headers=S, json={"question": f"Explain {fid} in simple terms", "lang": "en"})
check("assistant answers (Claude or rule-based fallback)", a.status_code == 200, a.text[:160])

passed = sum(r["ok"] for r in results)
print(json.dumps({"base": BASE, "passed": passed, "total": len(results), "health": health,
                  "scan_wall_s": round(dur, 1), "scanners": {k: v["status"] for k, v in scanners.items()},
                  "by_severity": detail.get("by_severity")}, indent=2))
sys.exit(0 if passed == len(results) else 1)
