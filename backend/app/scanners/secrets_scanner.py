"""Secret detection engine.

Primary: Gitleaks (run with --redact; raw secret values never leave the scanner process).
Fallback when the Gitleaks binary is not installed: Yelp detect-secrets, which reports only
hashed secrets and line numbers. The engine actually used is always reported to the user.
Evidence lines are additionally passed through redact_line(); secret findings are never sent to AI.
"""
from __future__ import annotations

import json
import shutil
from pathlib import Path

from ..config import Settings
from ..models import EvidenceStatus, Finding, ScannerStatus, Severity
from .common import read_line, redact_line, run_tool, version_of

_VERSION_CACHE: dict[str, str | None] = {}


def _title(rule: str) -> str:
    return rule.replace("-", " ").replace("_", " ").strip().title()


def run_secrets(project_dir: Path, cfg: Settings, timeout_s: int | None = None) -> tuple[list[Finding], ScannerStatus]:
    timeout_s = timeout_s or cfg.scan_timeout_s
    if shutil.which(cfg.gitleaks_bin):
        findings, st = _run_gitleaks(project_dir, cfg, timeout_s)
        if st.status == "completed":
            # Defence in depth: live CI showed Gitleaks and detect-secrets miss different lines, so run both and
            # union the results. Same-line agreement becomes "corroborated" in the pipeline (never "verified").
            ds, dst = _run_detect_secrets(project_dir, cfg, timeout_s)
            if dst.status == "completed":
                st.engine = "gitleaks+detect-secrets"
                st.version = f"{st.version} / {dst.version}"
                st.duration_ms += dst.duration_ms
                findings = findings + ds
                st.findings = len(findings)
                st.detail = ""
            return findings, st
        # Gitleaks is installed but failed: fall back rather than silently reporting nothing.
        fb, fst = _run_detect_secrets(project_dir, cfg, timeout_s)
        fst.detail = f"Gitleaks {st.status} ({st.detail}); detect-secrets fallback used."
        return fb, fst
    return _run_detect_secrets(project_dir, cfg, timeout_s)


def _run_gitleaks(project_dir: Path, cfg: Settings, timeout_s: int):
    home = cfg.data_dir / "home"
    report = home / f"gitleaks-{project_dir.parent.name}-{project_dir.name}.json"
    args = [cfg.gitleaks_bin, "dir", ".", "--report-format", "json", "--report-path", str(report),
            "--redact=100", "--no-banner", "--exit-code", "0", "--log-level", "error",
            "--max-target-megabytes", "2"]
    if "gl" not in _VERSION_CACHE:
        _VERSION_CACHE["gl"] = version_of([cfg.gitleaks_bin, "version"], home)
    res = run_tool(args, project_dir, timeout_s, home)
    st = ScannerStatus(name="Secret detection", engine="gitleaks", version=_VERSION_CACHE["gl"], status="completed",
                       duration_ms=res.duration_ms)
    if res.timed_out:
        report.unlink(missing_ok=True)
        st.status, st.detail = "timeout", f"Gitleaks exceeded the {timeout_s}s limit."
        return [], st
    try:
        items = json.loads(report.read_text()) if report.exists() else None
    except json.JSONDecodeError:
        items = None
    finally:
        report.unlink(missing_ok=True)
    if items is None:
        st.status, st.detail = "failed", f"Gitleaks did not produce a report (exit {res.returncode})."
        return [], st
    findings = []
    for it in items:
        rel = str(it.get("File", "")).removeprefix("./")
        line = int(it.get("StartLine", 0) or 0)
        src = read_line(project_dir / rel, line)
        evidence = redact_line(src[0][1].strip()) if src else "[redacted]"
        rule = it.get("RuleID", "generic-secret")
        findings.append(Finding(
            id="", engine="gitleaks", rule_id=f"gitleaks.{rule}", category="exposed-secret",
            title=it.get("Description") or _title(rule), severity=Severity.high, confidence="high", file=rel,
            line=line, end_line=int(it.get("EndLine", line) or line), evidence=evidence,
            message="A value matching a known credential format was found in the source tree.",
            cwe="CWE-798", owasp="A07:2021 - Identification and Authentication Failures",
            status=EvidenceStatus.scanner_reported, is_secret=True, fix_kind="manual",
        ))
    st.findings = len(findings)
    return findings, st


def _run_detect_secrets(project_dir: Path, cfg: Settings, timeout_s: int):
    home = cfg.data_dir / "home"
    if "ds" not in _VERSION_CACHE:
        _VERSION_CACHE["ds"] = version_of(["detect-secrets", "--version"], home)
    args = ["detect-secrets", "scan", "--all-files", "--exclude-files", r"(^|/)(node_modules|\.git|dist|build)/", "."]
    res = run_tool(args, project_dir, timeout_s, home)
    st = ScannerStatus(name="Secret detection", engine="detect-secrets", version=_VERSION_CACHE["ds"],
                       status="completed", duration_ms=res.duration_ms,
                       detail="Gitleaks binary not installed on this host; using detect-secrets fallback engine." if not shutil.which(cfg.gitleaks_bin) else "")
    if res.missing:
        st.status, st.detail = "unavailable", "No secret scanner (Gitleaks or detect-secrets) is installed."
        return [], st
    if res.timed_out:
        st.status, st.detail = "timeout", f"detect-secrets exceeded the {timeout_s}s limit."
        return [], st
    try:
        data = json.loads(res.stdout)
    except json.JSONDecodeError:
        st.status, st.detail = "failed", "detect-secrets returned unreadable output."
        return [], st
    findings = []
    for rel, items in data.get("results", {}).items():
        rel = rel.removeprefix("./")
        if rel == ".semgrepignore":
            continue
        for it in items:
            line = int(it.get("line_number", 0))
            src = read_line(project_dir / rel, line)
            evidence = redact_line(src[0][1].strip()) if src else "[redacted]"
            typ = it.get("type", "Secret")
            high = typ not in {"Secret Keyword", "Hex High Entropy String", "Base64 High Entropy String"}
            findings.append(Finding(
                id="", engine="detect-secrets", rule_id=f"detect-secrets.{typ.lower().replace(' ', '-')}",
                category="exposed-secret", title=typ, severity=Severity.high if high else Severity.medium,
                confidence="high" if high else "medium", file=rel, line=line, end_line=line, evidence=evidence,
                message="A value that looks like a credential was found in the source tree.",
                cwe="CWE-798", owasp="A07:2021 - Identification and Authentication Failures",
                status=EvidenceStatus.scanner_reported if high else EvidenceStatus.potential_weakness,
                is_secret=True, fix_kind="manual",
            ))
    st.findings = len(findings)
    return findings, st
