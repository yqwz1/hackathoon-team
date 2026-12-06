"""Hybrid security intelligence pipeline: runs the deterministic engines, normalises and deduplicates
their output into the unified finding schema, and attaches findings to architecture components."""
from __future__ import annotations

import hashlib
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Callable

from .config import Settings
from .knowledge import title_for
from .models import SEVERITY_ORDER, Coverage, EvidenceStatus, Finding, ScannerStatus
from .scanners.deps_scanner import run_osv
from .scanners.secrets_scanner import run_secrets
from .scanners.semgrep_scanner import run_semgrep
from .scanners.sql_rls import run_sql_rls
from .coverage import build_coverage
from .scanners.sql_policy import analyze_policies
from .workspace import inventory, iter_project_files, write_scanner_controls

ProgressFn = Callable[[str], None]


def finding_fingerprint(f: Finding) -> str:
    basis = f"{f.rule_id}|{f.file}|{' '.join(f.evidence.split())}|{f.package or ''}|{f.version or ''}"
    return hashlib.sha256(basis.encode()).hexdigest()[:16]


def dedupe(findings: list[Finding]) -> list[Finding]:
    """Drop exact duplicates. When a secret engine and a Semgrep secret rule hit the same line, keep the
    Semgrep finding (it has a fix template), mark it corroborated (agreement is not verification) and record the corroborating engine."""
    out: list[Finding] = []
    seen: set[tuple] = set()
    for f in findings:
        key = (f.rule_id, f.file, f.line, f.package, f.version)
        if key in seen:
            continue
        seen.add(key)
        out.append(f)
    # One secret per line: merge multiple secret-plugin hits on the same line into a single finding.
    merged: dict[tuple[str, int], Finding] = {}
    tmp: list[Finding] = []
    for f in out:
        if f.engine in ("gitleaks", "detect-secrets") and f.line:
            k = (f.file, f.line)
            if k in merged:
                prev = merged[k]
                if f.engine != prev.engine:
                    prev.corroborated_by = sorted(set(prev.corroborated_by) | {f.engine})
                    prev.status = EvidenceStatus.corroborated
                if f.title not in prev.title:
                    prev.title = f"{prev.title} + {f.title}"
                if SEVERITY_ORDER[f.severity.value] < SEVERITY_ORDER[prev.severity.value]:
                    prev.severity = f.severity
                if f.status == EvidenceStatus.scanner_reported and prev.status != EvidenceStatus.corroborated:
                    prev.status = EvidenceStatus.scanner_reported
                continue
            merged[k] = f
        tmp.append(f)
    out = tmp
    by_loc: dict[tuple[str, int], list[Finding]] = {}
    for f in out:
        if f.line:
            by_loc.setdefault((f.file, f.line), []).append(f)
    drop: set[int] = set()
    for group in by_loc.values():
        sem = [f for f in group if f.engine == "semgrep" and f.category == "hardcoded-secret"]
        sec = [f for f in group if f.engine in ("gitleaks", "detect-secrets")]
        if sem and sec:
            for s in sem:
                s.status = EvidenceStatus.corroborated
                s.corroborated_by = sorted({x.engine for x in sec})
                s.is_secret = True
            drop.update(id(x) for x in sec)
    return [f for f in out if id(f) not in drop]


def assign_ids(findings: list[Finding]) -> list[Finding]:
    findings.sort(key=lambda f: (SEVERITY_ORDER[f.severity.value], f.file, f.line, f.rule_id))
    for i, f in enumerate(findings, 1):
        f.id = f"F-{i:03d}"
        if f.engine in ("semgrep", "manaa-sql") and not f.title_ar:
            f.title = title_for(f.rule_id, f.title)
    return findings


def run_pipeline(project_dir: Path, cfg: Settings, progress: ProgressFn | None = None,
                 osv_post=None, osv_get=None, intake_excluded: list[tuple[str, str]] | None = None) -> dict:
    progress = progress or (lambda s: None)
    t0 = time.monotonic()
    write_scanner_controls(project_dir)
    inv = inventory(project_dir)
    coverage = Coverage(files_total=inv["total"], files_analyzed=inv["analyzed"], files_by_language=inv["by_lang"],
                        unsupported_files=inv["unsupported"])
    progress("static")
    with ThreadPoolExecutor(max_workers=1 if cfg.scan_sequential else 3) as pool:
        fut_sem = pool.submit(run_semgrep, project_dir, cfg)
        fut_sec = pool.submit(run_secrets, project_dir, cfg)
        fut_dep = pool.submit(run_osv, project_dir, cfg, coverage, osv_post, osv_get)
        sem, sem_st = fut_sem.result()
        rls, rls_st = run_sql_rls(project_dir)
        sem = sem + rls
        progress("secrets")
        sec, sec_st = fut_sec.result()
        progress("dependencies")
        dep, dep_st = fut_dep.result()
    progress("normalizing")
    findings = assign_ids(analyze_policies(project_dir, dedupe(sem + sec + dep)))
    statuses: list[ScannerStatus] = [sem_st, rls_st, sec_st, dep_st]
    build_coverage(project_dir, list(iter_project_files(project_dir)), intake_excluded or [], coverage,
                   {"semgrep": sem_st, "manaa-sql": rls_st, "secrets": sec_st, "osv": dep_st}, cfg.max_single_file_bytes)
    if coverage.unsupported_files:
        coverage.notes.append(f"{coverage.unsupported_files} file(s) have no code rules (documentation or other text); "
                              "they were checked by the secret scanners only.")
    if coverage.breakdown.get("skipped"):
        coverage.notes.append(f"{coverage.breakdown['skipped']} file(s) were skipped because of size limits or parse errors.")
    if sem_st.status not in ("completed", "partial"):
        coverage.notes.append("Static analysis did not complete; code weaknesses were NOT assessed.")
    if sec_st.status != "completed":
        coverage.notes.append("Secret detection did not complete; exposed credentials were NOT assessed.")
    return {
        "findings": findings, "scanners": statuses, "coverage": coverage,
        "duration_ms": int((time.monotonic() - t0) * 1000),
    }
