"""Evidence analysis for Row Level Security policy findings (text parsing only; nothing is executed).

The Semgrep rule `manaa.supabase.policy-using-true` only says "a policy has an always-true condition". What that
means depends on the policy's command (SELECT / INSERT / UPDATE / DELETE / ALL) and its roles. This module parses
the full CREATE POLICY statement and records exactly what it grants, so explanations never claim write access when
only read access is granted, and public reads are presented as something a person must judge (a product catalogue
may be public on purpose), not as a confirmed vulnerability.

PostgreSQL defaults: a policy without FOR applies to ALL commands; without TO it applies to PUBLIC (every role,
including Supabase's `anon` and `authenticated`).
"""
from __future__ import annotations

import re
from pathlib import Path

from ..models import Finding, Severity

RULE = "manaa.supabase.policy-using-true"
_STMT = re.compile(
    r"(?is)create\s+policy\s+(?P<name>\"[^\"]+\"|\w+)\s+on\s+(?P<table>[\w.\"]+)"
    r"(?:\s+as\s+(?P<kind>permissive|restrictive))?"
    r"(?:\s+for\s+(?P<cmd>all|select|insert|update|delete))?"
    r"(?:\s+to\s+(?P<roles>[\w\s,\"]+?))?"
    r"(?:\s+using\s*\((?P<using>.*?)\))?"
    r"(?:\s+with\s+check\s*\((?P<check>.*?)\))?\s*;")

WRITE = {"insert", "update", "delete", "all"}
PUBLIC_ROLES = {"public", "anon"}


def _clean(x: str | None) -> str:
    return " ".join((x or "").replace('"', "").split())


def parse_policy(statement: str) -> dict | None:
    m = _STMT.search(statement)
    if not m:
        return None
    roles = [r.strip().strip('"').lower() for r in (m.group("roles") or "public").split(",") if r.strip()]
    cmd = (m.group("cmd") or "all").lower()
    using, check = _clean(m.group("using")), _clean(m.group("check"))
    table = _clean(m.group("table"))
    table = table.split(".", 1)[1] if table.lower().startswith("public.") else table
    always_true_using = using.lower() == "true"
    always_true_check = check.lower() == "true"
    audience = ("anyone" if any(r in PUBLIC_ROLES for r in roles) else
                "authenticated" if roles == ["authenticated"] else "roles")
    if cmd == "select":
        access = "read"
    elif cmd == "all":
        access = "read_write"
    else:
        access = "write"
    return {"policy": _clean(m.group("name")), "table": table, "command": cmd.upper(), "roles": roles,
            "audience": audience, "using": using or None, "with_check": check or None,
            "always_true_using": always_true_using, "always_true_check": always_true_check,
            "permissive": (m.group("kind") or "permissive").lower() == "permissive", "access": access}


def statement_at(path: Path, line: int) -> str:
    try:
        text = path.read_text(errors="replace")
    except OSError:
        return ""
    lines = text.splitlines(keepends=True)
    start = sum(len(x) for x in lines[: max(0, line - 1)])
    end = text.find(";", start)
    return text[start: end + 1 if end >= 0 else len(text)]


def classify_policy(f: Finding, info: dict) -> None:
    """Severity and title follow what the policy actually grants. Status stays 'needs human review'."""
    f.details = {"kind": "rls_policy", **info}
    if info["access"] == "read":
        f.severity = Severity.low
        f.title = f"RLS policy lets {'anyone' if info['audience'] == 'anyone' else info['audience'] + ' users' if info['audience'] == 'authenticated' else 'the listed roles'} read every row of {info['table']}"
        f.title_ar = {"anyone": f"سياسة RLS تسمح لأي شخص بقراءة جميع صفوف {info['table']}",
                      "authenticated": f"سياسة RLS تسمح للمستخدمين المسجّلين بقراءة جميع صفوف {info['table']}",
                      "roles": f"سياسة RLS تسمح للأدوار المحددة بقراءة جميع صفوف {info['table']}"}[info["audience"]]
    else:
        f.severity = Severity.high if info["audience"] == "anyone" else Severity.medium
        verb = {"INSERT": "insert rows into", "UPDATE": "update every row of", "DELETE": "delete every row of",
                "ALL": "read and change every row of"}[info["command"]]
        verb_ar = {"INSERT": "إدراج صفوف في", "UPDATE": "تعديل جميع صفوف", "DELETE": "حذف جميع صفوف",
                   "ALL": "قراءة وتعديل جميع صفوف"}[info["command"]]
        who = {"anyone": ("anyone", "لأي شخص"), "authenticated": ("any signed-in user", "لأي مستخدم مسجّل"),
               "roles": ("the listed roles", "للأدوار المحددة")}[info["audience"]]
        f.title = f"RLS policy lets {who[0]} {verb} {info['table']}"
        f.title_ar = f"سياسة RLS تسمح {who[1]} ب{verb_ar} {info['table']}"


def analyze_policies(project_dir: Path, findings: list[Finding]) -> list[Finding]:
    for f in findings:
        if f.rule_id != RULE or not f.line:
            continue
        info = parse_policy(statement_at(project_dir / f.file, f.line))
        if info:
            classify_policy(f, info)
    return findings
