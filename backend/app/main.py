"""MANA'A API + static front-end, served as a single service."""
from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from pathlib import Path
from typing import Literal, Optional

from fastapi import Depends, FastAPI, File, Header, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse
from pydantic import BaseModel, Field

from . import ai as ai_mod
from .archive import ArchiveError, safe_extract_zip
from .config import settings
from .knowledge import RULE_TITLES, cwe_link
from .models import SEVERITY_ORDER
from .remediation import RemediationError
from .scanners.semgrep_scanner import semgrep_version
from .service import DEMO_PROJECTS, ScanStore
from .verification import available_test

APP_VERSION = "1.0.0"
cfg = settings
store = ScanStore(cfg)
app = FastAPI(title="MANA'A API", version=APP_VERSION, docs_url=None, redoc_url=None, openapi_url=None)

# ---------------------------------------------------------------- rate limiting (in-memory, per client IP)
_hits: dict[str, deque] = defaultdict(deque)
_hits_lock = threading.Lock()


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def rate_limit(request: Request, bucket: str, limit: int) -> None:
    key = f"{bucket}:{_client_ip(request)}"
    now = time.monotonic()
    with _hits_lock:
        q = _hits[key]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= limit:
            raise HTTPException(429, "Too many requests. Please wait a minute and try again.")
        q.append(now)


@app.middleware("http")
async def security_middleware(request: Request, call_next):
    if request.url.path.startswith("/api/"):
        try:
            rate_limit(request, "api", cfg.rate_limit_per_minute)
        except HTTPException as exc:
            return JSONResponse({"detail": exc.detail}, status_code=429)
        cl = request.headers.get("content-length")
        if cl and cl.isdigit() and int(cl) > cfg.max_upload_bytes + 64 * 1024:
            return JSONResponse({"detail": "Request body too large."}, status_code=413)
        if request.method in ("POST", "PUT", "PATCH") and not (cl and cl.isdigit()):
            # Without a declared length the size check above cannot run before parsing; refuse chunked bodies.
            return JSONResponse({"detail": "A Content-Length header is required."}, status_code=411)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
        "font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(Exception)
async def unhandled(request: Request, exc: Exception):  # never leak stack traces or paths
    return JSONResponse({"detail": "Internal error."}, status_code=500)


def _janitor():
    while True:
        time.sleep(60)
        try:
            store.purge_expired()
        except Exception:
            pass


threading.Thread(target=_janitor, daemon=True).start()


# ---------------------------------------------------------------- dependencies
def session(x_session_token: Optional[str] = Header(default=None)) -> str:
    h = store.valid_session(x_session_token)
    if not h:
        raise HTTPException(401, "A valid session is required. Reload the page to start a new session.")
    return h


def get_scan(scan_id: str, sess: str = Depends(session)):
    if len(scan_id) > 40:
        raise HTTPException(404, "Scan not found.")
    s = store.get(scan_id, sess)
    if s is None:
        raise HTTPException(404, "Scan not found.")
    return s


def completed_scan(scan=Depends(get_scan)):
    if scan.status != "completed":
        raise HTTPException(409, "Scan has not completed.")
    return scan


Lang = Literal["en", "ar"]


# ---------------------------------------------------------------- public endpoints
@app.get("/api/health")
def health():
    import shutil
    return {"status": "ok", "version": APP_VERSION, "ruleset": cfg.ruleset_version,
            "engines": {"semgrep": semgrep_version(cfg), "gitleaks": bool(shutil.which(cfg.gitleaks_bin)),
                        "detect_secrets": bool(shutil.which("detect-secrets")), "osv_enabled": cfg.osv_enabled},
            "ai_available": cfg.ai_available, "uploads_enabled": cfg.public_uploads_enabled}


@app.get("/api/config")
def public_config():
    return {"uploads_enabled": cfg.public_uploads_enabled, "ai_available": cfg.ai_available,
            "ai_provider": "Anthropic Claude" if cfg.ai_available else None,
            "ai_model": cfg.anthropic_model if cfg.ai_available else None,
            "limits": {"max_upload_mb": round(cfg.max_upload_bytes / 1048576, 1), "max_files": cfg.max_file_count,
                       "scan_timeout_s": cfg.scan_timeout_s},
            "retention_minutes": cfg.retention_minutes, "ruleset_version": cfg.ruleset_version,
            "supported_rules": [{"id": k, "title": v} for k, v in RULE_TITLES.items()]}


@app.post("/api/session")
def create_session(request: Request):
    rate_limit(request, "session", 20)
    return {"token": store.new_session(), "retention_minutes": cfg.retention_minutes}


@app.get("/api/demo/projects")
def demo_projects():
    out = []
    for pid, meta in DEMO_PROJECTS.items():
        d = cfg.demo_dir / meta["dir"]
        files = sorted(p.relative_to(d).as_posix() for p in d.rglob("*") if p.is_file())
        out.append({"id": pid, "name": meta["name"], "description": meta["description"], "files": files,
                    "controlled_demo": True})
    return out


# ---------------------------------------------------------------- scans
def _summary(s) -> dict:
    return {"id": s.id, "project_name": s.project_name, "source": s.source, "demo_id": s.demo_id, "status": s.status,
            "stage": s.stage, "stages_done": s.stages_done, "created_at": s.created_at, "completed_at": s.completed_at,
            "error": s.error, "findings_total": len(s.findings)}


@app.post("/api/scans/demo/{demo_id}")
def start_demo_scan(demo_id: str, request: Request, sess: str = Depends(session)):
    rate_limit(request, "scan", cfg.scan_rate_limit_per_minute)
    if demo_id not in DEMO_PROJECTS:
        raise HTTPException(404, "Unknown demo project.")
    try:
        s = store.start_demo(sess, demo_id)
    except ValueError as exc:
        raise HTTPException(429, str(exc))
    return _summary(s)


@app.post("/api/scans/upload")
async def upload_scan(request: Request, file: UploadFile = File(...), sess: str = Depends(session)):
    if not cfg.public_uploads_enabled:
        raise HTTPException(403, "Project uploads are disabled on this deployment. Use the controlled demo.")
    rate_limit(request, "scan", cfg.scan_rate_limit_per_minute)
    name = Path(file.filename or "project.zip").name
    if not name.lower().endswith(".zip"):
        raise HTTPException(400, "Upload a .zip archive of your project.")
    try:
        s = store.create(sess, name[:-4] or "project", "upload")
    except ValueError as exc:
        raise HTTPException(429, str(exc))
    tmp = s.root / "upload.zip"
    size = 0
    try:
        with open(tmp, "wb") as out:
            while chunk := await file.read(64 * 1024):
                size += len(chunk)
                if size > cfg.max_upload_bytes:
                    raise ArchiveError("Upload exceeds the maximum allowed size.")
                out.write(chunk)
        safe_extract_zip(tmp, s.original, cfg)
    except ArchiveError as exc:
        store.delete(s)
        raise HTTPException(400, str(exc))
    finally:
        tmp.unlink(missing_ok=True)  # the archive itself is never retained
    store._launch(s)
    return _summary(s)


@app.get("/api/scans")
def list_scans(sess: str = Depends(session)):
    return [_summary(s) for s in sorted(store.list_for(sess), key=lambda x: x.created_ts, reverse=True)]


@app.get("/api/scans/{scan_id}")
def scan_detail(scan=Depends(get_scan)):
    out = _summary(scan)
    if scan.status == "completed":
        by_sev = {k: 0 for k in SEVERITY_ORDER}
        for f in scan.findings:
            by_sev[f.severity.value] += 1
        out.update({
            "fingerprint": scan.fingerprint, "duration_ms": scan.duration_ms,
            "findings": [_finding_out(scan, f) for f in scan.findings],
            "by_severity": by_sev, "scanners": [x.model_dump() for x in scan.scanners],
            "coverage": scan.coverage.model_dump(), "ruleset_version": cfg.ruleset_version,
            "remediation": {"applied": sum(1 for f in scan.findings if f.remediation_status.value in (
                                "fix_applied", "still_detected", "not_detected_after_fix", "functional_test_passed", "functional_test_failed")),
                            "functional_test_passed": sum(1 for f in scan.findings if f.remediation_status.value == "functional_test_passed"),
                            "not_detected_after_fix": sum(1 for f in scan.findings if f.remediation_status.value == "not_detected_after_fix"),
                            "failed": sum(1 for f in scan.findings if f.remediation_status.value in ("functional_test_failed", "still_detected")),
                            "independently_verified": sum(1 for f in scan.findings if f.status.value == "independently_verified"),
                            "fixable": sum(1 for f in scan.findings if f.fix_available)},
        })
    return out


def _finding_out(scan, f) -> dict:
    d = f.model_dump()
    d["cwe_url"] = cwe_link(f.cwe)
    d["title_ar"] = RULE_TITLES.get(f.rule_id, {}).get("ar")
    d["defensive_test_available"] = available_test(f.rule_id, f.file, scan.source) is not None
    d["verification"] = scan.verifications.get(f.id)
    return d


@app.delete("/api/scans/{scan_id}")
def delete_scan(scan=Depends(get_scan)):
    store.delete(scan)
    return {"deleted": True}


@app.get("/api/scans/{scan_id}/findings/{finding_id}")
def finding_detail(finding_id: str, lang: Lang = "en", audience: Literal["simple", "technical"] = "simple",
                   scan=Depends(completed_scan)):
    f = next((x for x in scan.findings if x.id == finding_id), None)
    if not f:
        raise HTTPException(404, "Finding not found.")
    from .scanners.common import read_line, redact_line
    ctx = []
    if f.line:
        secret_lines = store.secret_locs(scan).get(f.file, set())
        for n, text in read_line(scan.original / f.file, f.line, 4):
            ctx.append({"line": n, "text": redact_line(text) if (n in secret_lines or f.is_secret) else text[:300],
                        "highlight": f.line <= n <= (f.end_line or f.line)})
    return {"finding": _finding_out(scan, f), "context": ctx,
            "explanation": ai_mod.explain_finding(f, lang, audience),
            "explanation_mode": "rule_based"}


@app.get("/api/scans/{scan_id}/architecture")
def architecture(scan=Depends(completed_scan)):
    return scan.architecture


# ---------------------------------------------------------------- assistant
class AskBody(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    lang: Lang = "en"
    audience: Literal["simple", "technical"] = "simple"
    share_snippets: bool = False
    finding_ids: list[str] = Field(default_factory=list, max_length=5)


@app.post("/api/scans/{scan_id}/assistant")
def assistant(body: AskBody, request: Request, scan=Depends(completed_scan)):
    rate_limit(request, "ai", 15)
    known = {f.id for f in scan.findings}
    provider = ai_mod.get_provider(cfg)
    fallback_reason = None
    if provider is not None:
        refused = ai_mod.BUDGET.take(cfg, scan.session)
        if refused:
            provider, fallback_reason = None, f"AI not used: {refused}."
    if provider is not None:
        summary = {"project": scan.project_name, "files_analyzed": scan.coverage.files_analyzed,
                   "scanners": [{"engine": s.engine, "status": s.status} for s in scan.scanners],
                   "dependency_coverage": scan.coverage.dependency_coverage, "coverage_notes": scan.coverage.notes[:5]}
        snippets = {}
        if body.share_snippets:  # explicit, per-request consent
            ids = [i for i in body.finding_ids if i in known] or [i for i in ai_mod._ID.findall(body.question.upper()) if i in known]
            for fid in ids[:3]:
                f = next(x for x in scan.findings if x.id == fid)
                snip = ai_mod.sanitized_snippet(scan.original, f, store.secret_locs(scan))
                if snip:
                    snippets[fid] = snip
        try:
            ans = ai_mod.ask_ai(provider, body.question, body.lang, body.audience,
                                ai_mod.build_context(summary, scan.findings, snippets), known)
            return {"mode": "ai", "provider": provider.name, "model": provider.model, "snippets_shared": sorted(snippets),
                    **ans.model_dump()}
        except ai_mod.ProviderError as exc:
            fallback_reason = f"AI provider unavailable ({exc})."
        except ValueError as exc:
            fallback_reason = f"AI response rejected by validation: {exc}"
    elif fallback_reason is None:
        fallback_reason = "AI is not configured on this deployment (no API key)." if cfg.ai_enabled else "AI is disabled by configuration."
    ans = ai_mod.rule_based_answer(body.question, scan.findings, body.lang, body.audience)
    return {"mode": "rule_based", "fallback_reason": fallback_reason, "snippets_shared": [], **ans.model_dump()}


# ---------------------------------------------------------------- remediation
@app.get("/api/scans/{scan_id}/findings/{finding_id}/remediation")
def remediation_proposal(finding_id: str, lang: Lang = "en", scan=Depends(completed_scan)):
    f = next((x for x in scan.findings if x.id == finding_id), None)
    if not f:
        raise HTTPException(404, "Finding not found.")
    try:
        out = store.propose(scan, f, lang)
        if lang == "ar" and out.get("guidance"):
            from .i18n import ar
            out["guidance"] = ar(out["guidance"])
        return out
    except RemediationError as exc:
        raise HTTPException(400, str(exc))


class AIFixBody(BaseModel):
    consent: bool
    lang: Lang = "en"


@app.post("/api/scans/{scan_id}/findings/{finding_id}/ai-proposal")
def ai_proposal(finding_id: str, body: AIFixBody, request: Request, scan=Depends(completed_scan)):
    rate_limit(request, "ai", 15)
    if not body.consent:
        raise HTTPException(400, "Explicit consent is required before sending a sanitised snippet to the AI provider.")
    provider = ai_mod.get_provider(cfg)
    if provider is None:
        raise HTTPException(503, "AI is not configured on this deployment.")
    refused = ai_mod.BUDGET.take(cfg, scan.session)
    if refused:
        raise HTTPException(429, f"AI not used: {refused}.")
    f = next((x for x in scan.findings if x.id == finding_id), None)
    if not f:
        raise HTTPException(404, "Finding not found.")
    try:
        return store.propose_ai(scan, f, body.lang, provider)
    except ai_mod.ProviderError as exc:
        raise HTTPException(503, f"AI provider unavailable ({exc}).")
    except (RemediationError, ValueError) as exc:
        raise HTTPException(422, str(exc))


class ApplyBody(BaseModel):
    proposal_id: str = Field(max_length=40)
    approved: bool


@app.post("/api/scans/{scan_id}/apply")
def apply_fix(body: ApplyBody, request: Request, scan=Depends(completed_scan)):
    rate_limit(request, "scan", cfg.scan_rate_limit_per_minute * 3)
    if not body.approved:
        raise HTTPException(400, "Changes are applied only after explicit approval.")
    try:
        return store.apply(scan, body.proposal_id)
    except RemediationError as exc:
        raise HTTPException(409, str(exc))


@app.get("/api/scans/{scan_id}/comparison")
def comparison(scan=Depends(completed_scan)):
    return store.comparison(scan)


@app.get("/api/scans/{scan_id}/patch")
def patch(scan=Depends(completed_scan)):
    text = store.patch(scan)
    return PlainTextResponse(text or "# No changes have been applied to the working copy.\n",
                             headers={"Content-Disposition": f'attachment; filename="manaa-{scan.id}.patch"'})


@app.get("/api/scans/{scan_id}/report")
def report(scan=Depends(completed_scan)):
    by_sev = {k: 0 for k in SEVERITY_ORDER}
    for f in scan.findings:
        by_sev[f.severity.value] += 1
    return {
        "report_type": "MANA'A Security Passport", "generated_at": __import__("datetime").datetime.now(
            __import__("datetime").timezone.utc).isoformat(timespec="seconds"),
        "project_name": scan.project_name, "scan_id": scan.id, "source": scan.source,
        "source_fingerprint_sha256": scan.fingerprint, "scan_timestamp": scan.completed_at,
        "scanners": [x.model_dump() for x in scan.scanners], "ruleset_version": cfg.ruleset_version,
        "app_version": APP_VERSION, "findings_summary": by_sev, "findings": [_finding_out(scan, f) for f in scan.findings],
        "coverage": scan.coverage.model_dump(), "comparison": store.comparison(scan),
        "verifications": scan.verifications, "events": scan.events,
        "references": ["https://cwe.mitre.org/", "https://owasp.org/Top10/", "https://osv.dev/"],
        "disclaimer": ("This Security Passport summarises automated scanner evidence at a point in time. It is NOT a formal "
                       "cybersecurity certification, audit or guarantee. Absence of findings does not mean absence of "
                       "vulnerabilities; see coverage and limitations."),
    }


# ---------------------------------------------------------------- static front-end (SPA)
DIST = cfg.frontend_dist


@app.get("/{full_path:path}", include_in_schema=False)
def spa(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(404, "Not found.")
    if not DIST.exists():
        return PlainTextResponse("MANA'A API is running. Front-end build not found (run `npm run build` in frontend/).")
    target = (DIST / full_path).resolve()
    if full_path and DIST.resolve() in target.parents and target.is_file():
        headers = {"Cache-Control": "public, max-age=31536000, immutable"} if "/assets/" in f"/{full_path}" else {}
        return FileResponse(target, headers=headers)
    return FileResponse(DIST / "index.html", headers={"Cache-Control": "no-cache"})
