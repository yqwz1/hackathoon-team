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
            "ai_provider": cfg.ai_provider_label,
            "ai_model": cfg.ai_model,
            "limits": {"max_upload_mb": round(cfg.max_upload_bytes / 1048576, 1), "max_files": cfg.max_file_count,
                       "scan_timeout_s": cfg.scan_timeout_s},
            "retention_minutes": cfg.retention_minutes, "ruleset_version": cfg.ruleset_version,
            "assistant": assistant_mode(),
            "demo_projects": len(DEMO_PROJECTS),
            "supported_rules": [{"id": k, "title": v} for k, v in RULE_TITLES.items()]}


EVIDENCE_DIR = Path(__file__).resolve().parent / "evidence"


@app.get("/api/evaluation")
def evaluation():
    """Sanitised benchmark evidence (metrics, counts, synthetic fixture names, versions) — no source or secrets."""
    import json
    try:
        return json.loads((EVIDENCE_DIR / "evaluation.json").read_text())
    except OSError:
        raise HTTPException(404, "Evaluation evidence is not available on this deployment.")


@app.get("/api/evaluation/summary.md")
def evaluation_summary():
    try:
        text = (EVIDENCE_DIR / "SUMMARY.md").read_text()
    except OSError:
        raise HTTPException(404, "Evaluation evidence is not available on this deployment.")
    return PlainTextResponse(text, media_type="text/markdown; charset=utf-8",
                             headers={"Content-Disposition": 'inline; filename="manaa-benchmark-summary.md"'})


@app.get("/api/evaluation/evaluation.json")
def evaluation_download():
    return FileResponse(EVIDENCE_DIR / "evaluation.json", media_type="application/json",
                        headers={"Content-Disposition": 'attachment; filename="manaa-evaluation-evidence.json"'})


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
            "error": s.error, "findings_total": len(s.findings), "server_time": _now()}


def _now() -> str:
    import datetime
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")


@app.post("/api/scans/demo/{demo_id}")
def start_demo_scan(demo_id: str, request: Request, sess: str = Depends(session)):
    rate_limit(request, "scan", cfg.scan_rate_limit_per_minute)
    if demo_id not in DEMO_PROJECTS:
        raise HTTPException(404, "Unknown demo project.")
    # Duplicate-submission guard: a second click (or a retried request) joins the scan already running for this session.
    running = [x for x in store.list_for(sess) if x.demo_id == demo_id and x.status in ("queued", "running")]
    if running:
        return {**_summary(running[0]), "reused": True}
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
        rep = safe_extract_zip(tmp, s.original, cfg)
        from .coverage import intake_reason
        s.intake_excluded = [(x.split(" (", 1)[0], intake_reason(x.split(" (", 1)[0], x)) for x in rep.skipped]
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
                            "fixable": sum(1 for f in scan.findings if f.fix_available), **scan_counts(scan)},
            "reviews": review_counts(scan),
        })
    return out


def _finding_out(scan, f) -> dict:
    d = f.model_dump()
    d["cwe_url"] = cwe_link(f.cwe)
    from .explain import arabic_title
    d["title_ar"] = arabic_title(f)
    d["defensive_test_available"] = available_test(f.rule_id, f.file, scan.source) is not None
    v = scan.verifications.get(f.id) or {}
    d["verification"] = scan.verifications.get(f.id)
    d["functional_test"] = functional_state(scan, f, v)
    d["static_recheck"] = ("not_rechecked" if "rescan_ms" not in v else "still_detected" if v.get("still_detected") else "not_detected")
    return d


def functional_state(scan, f, v: dict) -> str:
    """not_run | passed | failed | not_available — only an executed test can pass or fail.
    The baseline test that FAILS on the original demo code demonstrates the weakness; it is not a fix verification."""
    t = v.get("defensive_test")
    if t is not None and t.get("passed") is not None:
        return "passed" if t["passed"] else "failed"
    return "not_run" if available_test(f.rule_id, f.file, scan.source) is not None else "not_available"


REVIEW_STATUSES = ["confirmed_issue", "intended_behavior", "false_positive", "accepted_risk", "needs_investigation"]


def review_counts(scan) -> dict:
    by = {k: 0 for k in REVIEW_STATUSES}
    for f in scan.findings:
        if f.review:
            by[f.review["status"]] += 1
    reviewed = sum(by.values())
    return {"reviewed": reviewed, "pending": len(scan.findings) - reviewed, "by_status": by}


def scan_counts(scan) -> dict:
    fun = {"not_run": 0, "passed": 0, "failed": 0, "not_available": 0}
    stat = {"not_rechecked": 0, "still_detected": 0, "not_detected": 0}
    for f in scan.findings:
        v = scan.verifications.get(f.id) or {}
        fun[functional_state(scan, f, v)] += 1
        stat["not_rechecked" if "rescan_ms" not in v else "still_detected" if v.get("still_detected") else "not_detected"] += 1
    return {"functional_tests": fun, "static_recheck": stat}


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
    ai_consent: bool = False      # user accepted the external-processing notice for this request
    finding_ids: list[str] = Field(default_factory=list, max_length=5)


def assistant_mode() -> dict:
    """The assistant mode actually configured on this server (shown in the UI; never inferred by the client)."""
    if cfg.ai_available:
        return {"mode": "ai", "provider": cfg.ai_provider_label, "provider_id": cfg.ai_provider, "model": cfg.ai_model,
                "free_tier": cfg.ai_free_tier, "demo_only": cfg.ai_demo_only and cfg.ai_free_tier, "consent_required": True,
                "limits": {"per_session": cfg.ai_session_request_limit, "per_minute": cfg.ai_rpm_limit, "per_day": cfg.ai_daily_request_limit}}
    return {"mode": "rule_based", "provider": None, "model": None,
            "reason": "no_api_key" if cfg.ai_enabled else "disabled"}


# Fallback categories shown to users: "temporarily unavailable" vs. a deliberate knowledge-based answer.
TEMPORARY = {"quota_exhausted", "timeout", "network_error", "provider_unavailable", "model_unavailable", "busy",
             "rate_limited", "budget", "invalid_output", "auth_error", "blocked"}


def _fallback(kind: str, detail: str) -> dict:
    return {"fallback_kind": kind, "fallback_reason": detail, "ai_status": "temporarily_unavailable" if kind in TEMPORARY else "not_used"}


@app.post("/api/scans/{scan_id}/assistant")
def assistant(body: AskBody, request: Request, scan=Depends(completed_scan)):
    rate_limit(request, "ai", 15)
    known = {f.id for f in scan.findings}
    refs = ai_mod.check_refs(body.question, scan.findings)
    notice = ai_mod.unknown_message(refs["unknown"], refs["suggestions"], body.lang)
    validation = {"unknown_findings": refs["unknown"], "unknown_notice": notice, "suggested_findings": refs["suggestions"]}
    if refs["mentioned"] and not refs["valid"]:
        # Every referenced ID is unknown in THIS scan: answer with the validation message and spend no AI call.
        return {"mode": "validation", "fallback_reason": None, "snippets_shared": [], "answer": notice,
                "referenced_findings": [], "confidence": "high", "limitations": "", **validation}
    history: list = getattr(scan, "chat", [])
    provider = ai_mod.get_provider(cfg)
    fb = None
    if provider is None:
        fb = _fallback("not_configured", "AI is not configured on this deployment (no API key)." if cfg.ai_enabled else "AI is disabled by configuration.")
    elif not body.ai_consent:
        fb = _fallback("consent_required", "Generative AI was not used: the external-processing notice was not accepted.")
    elif getattr(provider, "free_tier", False) and cfg.ai_demo_only and scan.source != "demo":
        fb = _fallback("not_demo", "Generative AI on the free tier is limited to the bundled synthetic demo projects.")
    else:
        refused = ai_mod.BUDGET.take(cfg, scan.session)
        if refused:
            fb = _fallback("busy" if "busy" in refused else "rate_limited" if "per-minute" in refused else "budget",
                           f"AI not used: {refused}.")
    question, redacted = ai_mod.sanitize_user_text(body.question)
    if fb is None:
        try:
            summary = {"project": scan.project_name, "source": scan.source, "files_analyzed": scan.coverage.files_analyzed,
                       "scanners": [{"engine": s.engine, "status": s.status} for s in scan.scanners],
                       "dependency_coverage": scan.coverage.dependency_coverage, "coverage_notes": scan.coverage.notes[:5]}
            hist_refs = [r for h in history[-2:] for r in h.get("refs", [])]
            focus = ai_mod.retrieve(question, scan.findings, refs["valid"], hist_refs)
            snippets = {}
            if body.share_snippets:  # explicit, per-request consent
                ids = [i for i in body.finding_ids if i in known] or refs["valid"] or [f.id for f in focus[:2]]
                for fid in ids[:3]:
                    f = next(x for x in scan.findings if x.id == fid)
                    snip = ai_mod.sanitized_snippet(scan.original, f, store.secret_locs(scan))
                    if snip:
                        snippets[fid] = snip
            if refs["unknown"]:
                question += ("\n[MANA'A validation: these IDs do not exist in this scan and must not be explained or "
                             f"substituted: {', '.join(refs['unknown'])}]")
            ctx, sources, advisories = ai_mod.build_grounded_context(
                summary, scan.findings, focus, scan.verifications, snippets,
                [{"question": h["q"], "answer": h["a"]} for h in history])
            ans = ai_mod.ask_ai(provider, question, body.lang, body.audience, ctx, known, sources, advisories)
            out = {"mode": "ai", "provider": cfg.ai_provider_label or provider.name, "provider_id": provider.name,
                   "model": provider.model, "snippets_shared": sorted(snippets), "question_redacted": redacted,
                   "grounding": {"findings": [f.id for f in focus], "sources": sorted(sources)},
                   **ans.model_dump(), **validation}
            history.append({"q": question[:600], "a": ans.answer[:800], "refs": ans.referenced_findings})
            scan.chat = history[-6:]
            return out
        except ai_mod.ProviderError as exc:
            code = str(exc) or "provider_unavailable"
            fb = _fallback(code if code in TEMPORARY else "provider_unavailable", f"AI provider unavailable ({code}).")
        except ValueError as exc:
            fb = _fallback("invalid_output", f"AI response rejected by validation: {exc}")
        finally:
            ai_mod.BUDGET.release()
    ans = ai_mod.rule_based_answer(body.question, scan.findings, body.lang, body.audience)
    history.append({"q": question[:600], "a": ans.answer[:800], "refs": ans.referenced_findings})
    scan.chat = history[-6:]
    return {"mode": "rule_based", "snippets_shared": [], "question_redacted": redacted, **fb, **ans.model_dump(), **validation}


@app.get("/api/ai/status")
def ai_status():
    """Public, non-secret view of the configured assistant and its usage limits (no key material)."""
    return {**assistant_mode(), "usage": ai_mod.BUDGET.snapshot(cfg) if cfg.ai_available else None}


# ---------------------------------------------------------------- human review
class ReviewBody(BaseModel):
    status: Literal["confirmed_issue", "intended_behavior", "false_positive", "accepted_risk", "needs_investigation"]
    note: str = Field(min_length=1, max_length=1000)


@app.put("/api/scans/{scan_id}/findings/{finding_id}/review")
def set_review(finding_id: str, body: ReviewBody, scan=Depends(completed_scan)):
    f = next((x for x in scan.findings if x.id == finding_id), None)
    if not f:
        raise HTTPException(404, "Finding not found.")
    note = " ".join(body.note.split())
    if len(note) < 10:
        raise HTTPException(422, "Explain the decision in at least 10 characters.")
    now = _now()
    history = list((f.review or {}).get("history", []))
    if f.review:
        history.append({k: f.review[k] for k in ("status", "note", "updated_at")})
    # A human decision is stored beside the scanner evidence; it never changes or hides the finding itself.
    f.review = {"status": body.status, "note": note, "at": (f.review or {}).get("at", now), "updated_at": now,
                "decided_by": "human_reviewer", "history": history[-10:]}
    scan.events.append({"at": now, "finding_id": f.id, "status": f"review:{body.status}", "detail": "Human review decision recorded."})
    return {"finding_id": f.id, "review": f.review, "reviews": review_counts(scan)}


@app.delete("/api/scans/{scan_id}/findings/{finding_id}/review")
def reset_review(finding_id: str, scan=Depends(completed_scan)):
    f = next((x for x in scan.findings if x.id == finding_id), None)
    if not f:
        raise HTTPException(404, "Finding not found.")
    if f.review:
        scan.events.append({"at": _now(), "finding_id": f.id, "status": "review:reset",
                            "detail": f"Human review decision ({f.review['status']}) reset to pending."})
    f.review = None
    return {"finding_id": f.id, "review": None, "reviews": review_counts(scan)}


# ---------------------------------------------------------------- remediation
@app.get("/api/scans/{scan_id}/findings/{finding_id}/remediation")
def remediation_proposal(finding_id: str, lang: Lang = "en", scan=Depends(completed_scan)):
    f = next((x for x in scan.findings if x.id == finding_id), None)
    if not f:
        raise HTTPException(404, "Finding not found.")
    try:
        return store.propose(scan, f, lang)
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
    if getattr(provider, "free_tier", False) and cfg.ai_demo_only and scan.source != "demo":
        raise HTTPException(403, "Generative AI on the free tier is limited to the bundled synthetic demo projects.")
    f = next((x for x in scan.findings if x.id == finding_id), None)
    if not f:
        raise HTTPException(404, "Finding not found.")
    refused = ai_mod.BUDGET.take(cfg, scan.session)
    if refused:
        raise HTTPException(429, f"AI not used: {refused}.")
    try:
        return store.propose_ai(scan, f, body.lang, provider)
    except ai_mod.ProviderError as exc:
        raise HTTPException(503, f"AI provider unavailable ({exc}).")
    except (RemediationError, ValueError) as exc:
        raise HTTPException(422, str(exc))
    finally:
        ai_mod.BUDGET.release()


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
        "report_type": "MANA'A Security Passport", "report_title": {
            "en": "Security Passport: Automated Security Assessment Report", "ar": "جواز الأمان: تقرير فحص أمني آلي"},
        "reviews": review_counts(scan), "counts": scan_counts(scan), "generated_at": __import__("datetime").datetime.now(
            __import__("datetime").timezone.utc).isoformat(timespec="seconds"),
        "project_name": scan.project_name, "scan_id": scan.id, "source": scan.source,
        "source_fingerprint_sha256": scan.fingerprint, "scan_timestamp": scan.completed_at,
        "scanners": [x.model_dump() for x in scan.scanners], "ruleset_version": cfg.ruleset_version,
        "app_version": APP_VERSION, "findings_summary": by_sev, "findings": [_finding_out(scan, f) for f in scan.findings],
        "coverage": scan.coverage.model_dump(), "comparison": store.comparison(scan),
        "verifications": scan.verifications, "events": scan.events,
        "references": ["https://cwe.mitre.org/", "https://owasp.org/Top10/", "https://osv.dev/"],
        "disclaimer": {
            "en": ("This Security Passport is an automated security assessment report. It is not a formal security "
                   "certification, audit or guarantee, and it does not guarantee the absence of vulnerabilities. It reflects "
                   "only the assessed scope, the evidence available to the scanners and the time of the scan. Context-dependent "
                   "findings may still need human review."),
            "ar": ("جواز الأمان تقرير فحص أمني آلي. وهو ليس شهادة أمنية رسمية ولا تدقيقًا ولا ضمانًا، ولا يضمن خلو المشروع "
                   "من الثغرات. ويعكس فقط النطاق الذي فُحص والأدلة المتاحة لمحركات الفحص ووقت الفحص. وقد تحتاج النتائج المعتمدة على "
                   "السياق إلى مراجعة بشرية.")},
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
