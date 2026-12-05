"""Deterministic Supabase/PostgreSQL migration check (ruleset 2026.12.1): tables created without Row Level Security
ever being enabled or disabled anywhere in the project's SQL files. Semgrep cannot express "absence across
files", so this check is implemented directly. It parses text only; nothing is executed."""
from __future__ import annotations

import re
import time
from pathlib import Path

from ..models import EvidenceStatus, Finding, ScannerStatus, Severity
from ..workspace import iter_project_files

_CREATE = re.compile(r"(?im)^\s*create\s+(?:unlogged\s+)?table\s+(?:if\s+not\s+exists\s+)?([\w.\"]+)")
_RLS = re.compile(r"(?i)alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?([\w.\"]+)\s+(?:enable|disable|force)\s+row\s+level\s+security")
RULE_ID = "manaa.supabase.rls-not-enabled"


def _norm(name: str) -> str:
    n = name.replace('"', "").lower()
    return n.split(".", 1)[1] if n.startswith("public.") else n


def run_sql_rls(project_dir: Path) -> tuple[list[Finding], ScannerStatus]:
    t0 = time.monotonic()
    created: list[tuple[str, str, int, str]] = []
    mentioned: set[str] = set()
    n_files = 0
    for path, rel in iter_project_files(project_dir):
        if path.suffix.lower() != ".sql":
            continue
        n_files += 1
        text = path.read_text(errors="replace")
        for m in _RLS.finditer(text):
            mentioned.add(_norm(m.group(1)))
        for m in _CREATE.finditer(text):
            line = text.count("\n", 0, m.start(1)) + 1
            created.append((_norm(m.group(1)), rel, line, text.splitlines()[line - 1].strip()[:240]))
    findings = [Finding(
        id="", engine="manaa-sql", rule_id=RULE_ID, category="supabase-misconfiguration", title=RULE_ID,
        severity=Severity.high, confidence="medium", file=rel, line=line, end_line=line, evidence=ev,
        message=f"Table '{name}' is created but Row Level Security is never enabled for it in the project's SQL files. "
                "In Supabase, such a table may be readable or writable through the public API.",
        cwe="CWE-284", owasp="A01:2021 - Broken Access Control", status=EvidenceStatus.potential_weakness, fix_kind="manual",
    ) for name, rel, line, ev in created if name not in mentioned]
    st = ScannerStatus(name="SQL access-control check", engine="manaa-sql", version="2026.12.1",
                       status="completed" if n_files else "skipped", detail="" if n_files else "No .sql files found.",
                       duration_ms=int((time.monotonic() - t0) * 1000), findings=len(findings))
    return findings, st
