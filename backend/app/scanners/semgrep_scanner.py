"""Static analysis engine: Semgrep CE with the pinned local MANA'A ruleset only (no registry, no metrics)."""
from __future__ import annotations

import json
from pathlib import Path

from ..config import Settings
from ..models import EvidenceStatus, Finding, ScannerStatus, Severity
from .common import read_line, redact_line, run_tool, version_of

_VERSION_CACHE: dict[str, str | None] = {}


def normalize_rule_id(check_id: str) -> str:
    idx = check_id.find("manaa.")
    return check_id[idx:] if idx >= 0 else check_id


def semgrep_version(cfg: Settings) -> str | None:
    if "v" not in _VERSION_CACHE:
        _VERSION_CACHE["v"] = version_of([cfg.semgrep_bin, "--version"], cfg.data_dir / "home")
    return _VERSION_CACHE["v"]


def run_semgrep(project_dir: Path, cfg: Settings, timeout_s: int | None = None) -> tuple[list[Finding], ScannerStatus]:
    timeout_s = timeout_s or cfg.scan_timeout_s
    args = [
        cfg.semgrep_bin, "scan", "--config", str(cfg.rules_dir), "--json", "--quiet",
        "--metrics=off", "--disable-version-check", "--no-git-ignore",
        "--timeout", "20", "--max-target-bytes", str(cfg.max_single_file_bytes), "--jobs", "1", ".",
    ]
    res = run_tool(args, project_dir, timeout_s, cfg.data_dir / "home")
    status = ScannerStatus(name="Static analysis", engine="semgrep", version=semgrep_version(cfg), status="completed",
                           duration_ms=res.duration_ms)
    if res.missing:
        status.status, status.detail = "unavailable", "Semgrep is not installed on this server."
        return [], status
    if res.timed_out:
        status.status, status.detail = "timeout", f"Semgrep exceeded the {timeout_s}s scan limit."
        return [], status
    try:
        data = json.loads(res.stdout or "{}")
    except json.JSONDecodeError:
        status.status, status.detail = "failed", "Semgrep returned unreadable output."
        return [], status
    if res.returncode not in (0, 1) and not data.get("results"):
        status.status, status.detail = "failed", f"Semgrep exited with code {res.returncode}."
        return [], status

    findings: list[Finding] = []
    for r in data.get("results", []):
        rule_id = normalize_rule_id(r.get("check_id", ""))
        extra = r.get("extra", {})
        meta = extra.get("metadata", {})
        rel = r.get("path", "").removeprefix("./")
        line = r.get("start", {}).get("line", 0)
        src_lines = read_line(project_dir / rel, line)
        evidence = src_lines[0][1].strip()[:240] if src_lines else ""
        confidence = meta.get("confidence", "medium")
        sev = meta.get("manaa_severity", "medium")
        template = meta.get("manaa_fix_template")
        if template:
            from ..remediation import template_applies
            so, eo = r.get("start", {}).get("offset"), r.get("end", {}).get("offset")
            try:
                seg = (project_dir / rel).read_bytes()[so:eo] if so is not None and eo is not None else b""
            except OSError:
                seg = b""
            if not template_applies(template, seg):
                template = None
        is_secret = meta.get("manaa_category") == "hardcoded-secret"
        if is_secret:
            evidence = redact_line(evidence)
        findings.append(Finding(
            id="", engine="semgrep", rule_id=rule_id, category=meta.get("manaa_category", "other"),
            title=rule_id, severity=Severity(sev), confidence=confidence, file=rel, line=line,
            end_line=r.get("end", {}).get("line", line), evidence=evidence,
            message=" ".join(extra.get("message", "").split()), cwe=meta.get("cwe"), owasp=meta.get("owasp"),
            status=(EvidenceStatus.scanner_reported if confidence == "high" else EvidenceStatus.manual_review_required
                    if confidence == "low" or meta.get("manaa_review") else EvidenceStatus.potential_weakness),
            fix_available=bool(template), fix_kind="template" if template else "manual",
            start_offset=r.get("start", {}).get("offset"), end_offset=r.get("end", {}).get("offset"),
            fix_text=extra.get("fix"), is_secret=is_secret,
        ))
    status.scanned_paths = [p.removeprefix("./") for p in (data.get("paths") or {}).get("scanned", [])]
    errs = [e for e in data.get("errors", []) if e.get("level") == "error"]
    status.error_paths = sorted({str(e.get("path", "")).removeprefix("./") for e in errs if e.get("path")})
    if errs:
        status.status = "partial"
        status.detail = f"{len(errs)} file(s) could not be fully parsed."
    status.findings = len(findings)
    return findings, status
