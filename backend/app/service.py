"""Scan lifecycle: session-scoped storage, background scans, remediation + rescan + verification, retention."""
from __future__ import annotations

import hashlib
import secrets
import shutil
import threading
import time
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from . import ai as ai_mod
from .architecture import build_map
from .config import Settings
from .knowledge import entry
from .models import SEVERITY_ORDER, Coverage, EvidenceStatus, Finding, RemediationStatus, ScannerStatus
from .pipeline import dedupe, finding_fingerprint, run_pipeline
from .remediation import (FIX_NOTES, TEMPLATE_FOLLOW_UP, Proposal, RemediationError, build_template_fix, project_patch, safe_path,
                          sha256, unified_diff, validate_ai_replacement)
from .scanners.secrets_scanner import run_secrets
from .scanners.semgrep_scanner import run_semgrep
from .scanners.sql_policy import analyze_policies
from .scanners.sql_rls import run_sql_rls
from .verification import available_test, run_defensive_test
from .workspace import copy_tree_clean, fingerprint, new_id, remove_tree, write_scanner_controls

DEMO_PROJECTS = {
    "nakhla-market": {"dir": "shopfront-vulnerable", "name": "Nakhla Market (demo, original)",
                      "description": {"en": "Fictional e-commerce app (Express API, React components, Supabase migration) with deliberately insecure, synthetic fixtures.",
                                      "ar": "تطبيق متجر إلكتروني خيالي (واجهة Express ومكونات React وملف ترحيل Supabase) يحتوي على نماذج اصطناعية غير آمنة عمدًا."}},
    "nakhla-market-fixed": {"dir": "shopfront-fixed", "name": "Nakhla Market (demo, corrected)",
                            "description": {"en": "The same fictional app with reviewed, corrected code. Use it to compare before and after.",
                                            "ar": "التطبيق الخيالي نفسه بعد تصحيح الكود ومراجعته. استخدمه للمقارنة قبل التصحيح وبعده."}},
}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


@dataclass
class Scan:
    id: str
    session: str
    project_name: str
    source: str                      # "demo" | "upload"
    demo_id: Optional[str]
    root: Path
    created_at: str = field(default_factory=now_iso)
    created_ts: float = field(default_factory=time.time)
    completed_at: Optional[str] = None
    status: str = "queued"
    stage: str = "queued"
    stages_done: list = field(default_factory=list)
    error: Optional[str] = None
    fingerprint: str = ""
    findings: list[Finding] = field(default_factory=list)
    scanners: list[ScannerStatus] = field(default_factory=list)
    coverage: Coverage = field(default_factory=Coverage)
    duration_ms: int = 0
    architecture: dict = field(default_factory=dict)
    working_findings: list[Finding] = field(default_factory=list)
    proposals: dict = field(default_factory=dict)
    events: list = field(default_factory=list)
    verifications: dict = field(default_factory=dict)
    rescans: list = field(default_factory=list)
    intake_excluded: list = field(default_factory=list)
    chat: list = field(default_factory=list)          # last assistant turns (sanitised), for follow-up questions; deleted with the scan
    lock: threading.Lock = field(default_factory=threading.Lock)

    @property
    def original(self) -> Path:
        return self.root / "original"

    @property
    def working(self) -> Path:
        return self.root / "working"


class ScanStore:
    def __init__(self, cfg: Settings):
        self.cfg = cfg
        self.scans: dict[str, Scan] = {}
        self.sessions: dict[str, float] = {}
        self._lock = threading.Lock()
        # Memory guard: Semgrep needs ~200 MB, so on a 512 MB host only one scan or rescan may run at a time.
        self.slots = threading.BoundedSemaphore(cfg.max_concurrent_scans)
        cfg.data_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
        (cfg.data_dir / "home").mkdir(exist_ok=True)
        # Leftover workspaces from a previous process are deleted at start-up (no persistence by design).
        shutil.rmtree(cfg.data_dir / "workspaces", ignore_errors=True)
        (cfg.data_dir / "workspaces").mkdir(mode=0o700)

    # ---------------------------------------------------------------- sessions
    def new_session(self) -> str:
        token = secrets.token_urlsafe(32)
        with self._lock:
            self.sessions[hash_token(token)] = time.time()
        return token

    def valid_session(self, token: Optional[str]) -> Optional[str]:
        if not token or len(token) > 100:
            return None
        h = hash_token(token)
        with self._lock:
            if h in self.sessions:
                self.sessions[h] = time.time()
                return h
        return None

    def get(self, scan_id: str, session_hash: str) -> Optional[Scan]:
        s = self.scans.get(scan_id)
        if s is None or not secrets.compare_digest(s.session, session_hash):
            return None  # identical response for "missing" and "someone else's": no existence oracle
        return s

    def list_for(self, session_hash: str) -> list[Scan]:
        return [s for s in self.scans.values() if s.session == session_hash]

    def delete(self, scan: Scan) -> None:
        with self._lock:
            self.scans.pop(scan.id, None)
        remove_tree(scan.root)

    def purge_expired(self) -> int:
        cutoff = time.time() - self.cfg.retention_minutes * 60
        expired = [s for s in list(self.scans.values()) if s.created_ts < cutoff and s.status != "running"]
        for s in expired:
            self.delete(s)
        with self._lock:
            for h, ts in list(self.sessions.items()):
                if ts < cutoff and not any(s.session == h for s in self.scans.values()):
                    self.sessions.pop(h, None)
        return len(expired)

    # ---------------------------------------------------------------- creation
    def create(self, session_hash: str, project_name: str, source: str, demo_id: Optional[str] = None) -> Scan:
        if len(self.list_for(session_hash)) >= self.cfg.max_scans_per_session:
            raise ValueError("Scan limit for this session reached. Delete an older scan first.")
        sid = new_id("scan")
        root = self.cfg.data_dir / "workspaces" / sid
        root.mkdir(parents=True, mode=0o700)
        scan = Scan(id=sid, session=session_hash, project_name=project_name[:80], source=source, demo_id=demo_id, root=root)
        with self._lock:
            self.scans[sid] = scan
        return scan

    def start_demo(self, session_hash: str, demo_id: str, osv_post=None, osv_get=None) -> Scan:
        meta = DEMO_PROJECTS[demo_id]
        scan = self.create(session_hash, meta["name"], "demo", demo_id)
        scan.intake_excluded = copy_tree_clean(self.cfg.demo_dir / meta["dir"], scan.original)
        self._launch(scan, osv_post, osv_get)
        return scan

    def _launch(self, scan: Scan, osv_post=None, osv_get=None) -> None:
        t = threading.Thread(target=self.run_scan, args=(scan, osv_post, osv_get), daemon=True)
        t.start()

    def run_scan(self, scan: Scan, osv_post=None, osv_get=None) -> None:
        def progress(stage: str):
            if scan.stage not in scan.stages_done and scan.stage != "queued":
                scan.stages_done.append(scan.stage)
            scan.stage = stage
        self.slots.acquire()          # queued scans keep status "queued" until a slot is free
        try:
            scan.status = "running"
            progress("preparing")
            scan.fingerprint = fingerprint(scan.original)
            res = run_pipeline(scan.original, self.cfg, progress, osv_post, osv_get, intake_excluded=scan.intake_excluded)
            scan.findings, scan.scanners, scan.coverage, scan.duration_ms = (
                res["findings"], res["scanners"], res["coverage"], res["duration_ms"])
            progress("mapping")
            scan.architecture = build_map(scan.original, scan.findings)
            for f in scan.findings:
                if f.fix_available:
                    f.remediation_status = RemediationStatus.fix_suggested
                else:
                    f.remediation_status = RemediationStatus.manual_verification_required
            # Controlled demo only: a reviewed defensive test that FAILS on the original, internal fixture
            # independently demonstrates the weakness. Uploaded code is never executed.
            if scan.source == "demo":
                progress("verifying")
                for f in scan.findings:
                    t = run_defensive_test(self.cfg, scan.original, f.rule_id, f.file, scan.source)
                    if t is not None and t["passed"] is False:
                        f.status = EvidenceStatus.independently_verified
                        scan.verifications.setdefault(f.id, {})["baseline_test"] = t
            copy_tree_clean(scan.original, scan.working)
            write_scanner_controls(scan.working)
            scan.working_findings = [f.model_copy(deep=True) for f in scan.findings if f.engine != "osv"]
            for f in scan.working_findings:
                f.start_offset = next(x.start_offset for x in scan.findings if x.id == f.id)
                f.end_offset = next(x.end_offset for x in scan.findings if x.id == f.id)
                f.fix_text = next(x.fix_text for x in scan.findings if x.id == f.id)
            progress("done")
            scan.status = "completed"
        except Exception as exc:  # never leak internals
            scan.status, scan.error = "failed", f"Scan failed ({type(exc).__name__})."
        finally:
            scan.completed_at = now_iso()
            self.slots.release()

    # ---------------------------------------------------------------- helpers
    def secret_locs(self, scan: Scan, working: bool = False) -> dict[str, set[int]]:
        locs: dict[str, set[int]] = {}
        for f in (scan.working_findings if working else scan.findings):
            if f.is_secret and f.line:
                locs.setdefault(f.file, set()).update(range(f.line, (f.end_line or f.line) + 1))
        return locs

    def _current(self, scan: Scan, f: Finding) -> Optional[Finding]:
        fp = finding_fingerprint(f)
        cands = [w for w in scan.working_findings if w.rule_id == f.rule_id and w.file == f.file]
        exact = [w for w in cands if finding_fingerprint(w) == fp]
        if exact:
            return min(exact, key=lambda w: abs(w.line - f.line))
        same_line = [w for w in cands if w.line == f.line]
        return same_line[0] if same_line else None

    # ---------------------------------------------------------------- remediation
    def propose(self, scan: Scan, f: Finding, lang: str) -> dict:
        from .explain import explain
        ex = explain(f, lang)
        manual = {"kind": "manual", "finding_id": f.id, "available": False,
                  "guidance": ex["fix"], "steps": ex["remediation"], "verification": ex["verification"],
                  "limitations": ex["limitations"], "context_required": ex["context_required"],
                  "defensive_test": available_test(f.rule_id, f.file, scan.source)}
        if f.engine == "osv":
            manual["steps"] = ex["remediation"] + [{"en": "MANA'A does not run package installs or edit lockfiles.",
                                                    "ar": "لا تشغّل مناعة أوامر تثبيت الحزم ولا تعدّل ملفات القفل."}[lang]]
            return manual
        if not f.fix_available:
            return manual
        cur = self._current(scan, f)
        if cur is None:
            return {**manual, "kind": "none", "guidance": {"en": "The original rule no longer reports this finding in the working copy.",
                                                           "ar": "لم تعد القاعدة الأصلية تُبلغ عن هذه النتيجة في نسخة العمل."}[lang]}
        template = {
            "manaa.crypto.weak-hash-algorithm": "weak-hash-to-sha256", "manaa.secrets.hardcoded-jwt-secret": "jwt-secret-from-env",
            "manaa.cors.wildcard-origin": "cors-allowlist-from-env", "manaa.xss.dom-inner-html-assignment": "innerhtml-to-textcontent",
            "manaa.supabase.rls-disabled": "rls-enable"}.get(f.rule_id)
        if not template:
            return manual
        path = safe_path(scan.working, f.file)
        old = path.read_bytes()
        new = build_template_fix(scan.working, cur, template)
        pid = new_id("prop")
        prop = Proposal(id=pid, finding_id=f.id, file=f.file, kind="template", template=template,
                        base_sha256=sha256(old), new_content=new, notes=FIX_NOTES.get(template, {}))
        prop.diff = unified_diff(f.file, old, new, self.secret_locs(scan, working=True).get(f.file, set()))
        scan.proposals[pid] = prop
        return {"kind": "template", "finding_id": f.id, "available": True, "proposal_id": pid, "file": f.file,
                "template": template, "diff": prop.diff, "notes": prop.notes.get(lang, ""),
                "defensive_test": available_test(f.rule_id, f.file, scan.source)}

    def propose_ai(self, scan: Scan, f: Finding, lang: str, provider) -> dict:
        if f.is_secret or f.engine == "osv":
            raise RemediationError("AI proposals are not available for secrets or dependency findings.")
        cur = self._current(scan, f) or f
        snippet = ai_mod.sanitized_snippet(scan.working, cur, self.secret_locs(scan, True), context=6)
        if not snippet:
            raise RemediationError("No source context available.")
        proposal = ai_mod.ask_ai_fix(provider, cur, snippet, lang)
        path = safe_path(scan.working, f.file)
        old = path.read_bytes()
        lo, hi = max(1, cur.line - 6), cur.line + 6
        if not (lo <= proposal.start_line <= proposal.end_line <= hi):
            raise RemediationError("AI proposal targets lines outside the reviewed snippet and was rejected.")
        new_text = validate_ai_replacement(old.decode(), proposal.start_line, proposal.end_line, proposal.replacement)
        new = new_text.encode()
        pid = new_id("prop")
        prop = Proposal(id=pid, finding_id=f.id, file=f.file, kind="ai", template=None, base_sha256=sha256(old),
                        new_content=new, notes={lang: proposal.explanation})
        prop.diff = unified_diff(f.file, old, new, self.secret_locs(scan, working=True).get(f.file, set()))
        scan.proposals[pid] = prop
        return {"kind": "ai", "finding_id": f.id, "available": True, "proposal_id": pid, "file": f.file, "diff": prop.diff,
                "notes": proposal.explanation, "ai_model": getattr(provider, "model", None),
                "defensive_test": available_test(f.rule_id, f.file, scan.source)}

    def apply(self, scan: Scan, proposal_id: str) -> dict:
        with self.slots, scan.lock:
            prop: Proposal | None = scan.proposals.get(proposal_id)
            if prop is None:
                raise RemediationError("Unknown or expired proposal.")
            f = next(x for x in scan.findings if x.id == prop.finding_id)
            path = safe_path(scan.working, prop.file)
            old = path.read_bytes()
            if sha256(old) != prop.base_sha256:
                raise RemediationError("The file changed since this proposal was created. Request a new proposal.")
            before = [w for w in scan.working_findings]
            path.write_bytes(prop.new_content)
            scan.proposals.pop(proposal_id, None)
            f.remediation_status = RemediationStatus.fix_applied
            if prop.template and prop.template in TEMPLATE_FOLLOW_UP:
                f.follow_up = TEMPLATE_FOLLOW_UP[prop.template]["en"]
                f_follow_ar = TEMPLATE_FOLLOW_UP[prop.template]["ar"]
            else:
                f.follow_up = "Review the AI-proposed change by hand; it was validated for scope and safety, not correctness."
                f_follow_ar = "راجع التعديل المقترح من الذكاء الاصطناعي يدويًا؛ فقد تم التحقق من نطاقه وأمانه وليس من صحته."
            changed = _changed_new_lines(old, prop.new_content)
            # Rescan the working copy with the code and secret engines (dependency results are unchanged).
            t0 = time.monotonic()
            sem, sem_st = run_semgrep(scan.working, self.cfg)
            sec, sec_st = run_secrets(scan.working, self.cfg)
            if sem_st.status not in ("completed", "partial"):
                f.remediation_status = RemediationStatus.fix_applied
                result = {"finding_id": f.id, "status": f.remediation_status.value,
                          "detail": f"Rescan could not complete ({sem_st.status}); the fix is applied but unverified.",
                          "scanner_detail": sem_st.detail}
                scan.events.append({"at": now_iso(), **result})
                return result
            scan.working_findings = analyze_policies(scan.working, dedupe(sem + run_sql_rls(scan.working)[0] + sec))
            dur = int((time.monotonic() - t0) * 1000)
            still = [w for w in scan.working_findings if w.rule_id == f.rule_id and w.file == f.file
                     and (w.line in changed or finding_fingerprint(w) == finding_fingerprint(f))]
            before_fps = {finding_fingerprint(w) for w in before}
            new_issues = [w for w in scan.working_findings if w.file == f.file and finding_fingerprint(w) not in before_fps]
            test = None
            if still:
                f.remediation_status = RemediationStatus.still_detected
                detail = "The original rule still reports this issue after the change."
            else:
                f.remediation_status = RemediationStatus.not_detected_after_fix
                detail = "The original rule no longer reports this issue in the working copy."
                test = run_defensive_test(self.cfg, scan.working, f.rule_id, f.file, scan.source)
                if test is not None:
                    if test["passed"] is True:
                        f.remediation_status = RemediationStatus.functional_test_passed
                        detail += " A specific defensive functional test passed."
                    elif test["passed"] is False:
                        f.remediation_status = RemediationStatus.functional_test_failed
                        detail += " However, the defensive functional test failed."
            # Re-evaluate sibling findings in the same file whose verification depended on this change.
            for f2 in scan.findings:
                if f2 is f or f2.file != f.file or f2.remediation_status not in (
                        RemediationStatus.functional_test_failed, RemediationStatus.not_detected_after_fix):
                    continue
                if any(w.rule_id == f2.rule_id and finding_fingerprint(w) == finding_fingerprint(f2) for w in scan.working_findings):
                    continue
                t2 = run_defensive_test(self.cfg, scan.working, f2.rule_id, f2.file, scan.source)
                if t2 is not None and t2["passed"] is True:
                    f2.remediation_status = RemediationStatus.functional_test_passed
                    if f2.id in scan.verifications:
                        scan.verifications[f2.id]["defensive_test"] = t2
                    scan.events.append({"at": now_iso(), "finding_id": f2.id, "status": f2.remediation_status.value,
                                        "detail": f"Defensive test re-run after fixing {f.id} passed."})
            if new_issues:
                detail += f" Note: {len(new_issues)} new finding(s) appeared in this file after the change. Review required."
            baseline = scan.verifications.get(f.id, {}).get("baseline_test")
            scan.verifications[f.id] = {"baseline_test": baseline, "rescan_ms": dur, "still_detected": bool(still), "defensive_test": test,
                                        "new_findings_in_file": [{"rule_id": w.rule_id, "line": w.line} for w in new_issues],
                                        "kind": prop.kind, "at": now_iso()}
            sev_counts = _sev_counts(scan.working_findings)
            scan.rescans.append({"at": now_iso(), "trigger": f.id, "duration_ms": dur, "findings": len(scan.working_findings),
                                 "by_severity": sev_counts, "engines": [sem_st.model_dump(), sec_st.model_dump()]})
            from .i18n import ar as _ar
            result = {"finding_id": f.id, "status": f.remediation_status.value, "evidence_status": f.status.value,
                      "detail": detail, "detail_ar": _ar(detail), "follow_up": {"en": f.follow_up, "ar": f_follow_ar}, "verification": scan.verifications[f.id]}
            scan.events.append({"at": now_iso(), "finding_id": f.id, "status": f.remediation_status.value, "detail": detail})
            return result

    def patch(self, scan: Scan) -> str:
        locs = self.secret_locs(scan)
        return project_patch(scan.original, scan.working, locs)

    def comparison(self, scan: Scan) -> dict:
        orig_code = [f for f in scan.findings if f.engine != "osv"]
        return {
            "before": {"total": len(orig_code), "by_severity": _sev_counts(orig_code)},
            "after": {"total": len(scan.working_findings), "by_severity": _sev_counts(scan.working_findings)},
            "rescans": scan.rescans,
            "remediation": {s.value: sum(1 for f in scan.findings if f.remediation_status == s) for s in RemediationStatus},
            "note_ar": "تُستثنى نتائج المكتبات من هذه المقارنة لأن مناعة لا تعدّل ملفات القفل.",
            "note": "Dependency findings are excluded from this comparison because MANA'A does not modify lockfiles.",
        }


def _sev_counts(fs: list[Finding]) -> dict:
    out = {k: 0 for k in SEVERITY_ORDER}
    for f in fs:
        out[f.severity.value] += 1
    return out


def _changed_new_lines(old: bytes, new: bytes) -> set[int]:
    import difflib
    a, b = old.decode(errors="replace").splitlines(), new.decode(errors="replace").splitlines()
    out: set[int] = set()
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_opcodes():
        if tag != "equal":
            out.update(range(j1 + 1, max(j2, j1 + 1) + 1))
    return out
