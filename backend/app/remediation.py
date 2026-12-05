"""Safe defensive remediation.

- Proposals are computed from reviewed fix templates (Semgrep `fix` output, or the small Python
  templates below) or, when configured and consented to, from the AI provider (validated separately).
- Changes are only ever applied to the scan's isolated working copy — never to the original upload.
- Every proposal is bound to the SHA-256 of the file it was computed against, so stale proposals
  cannot be applied after other changes.
- Diffs shown to users and exported patches redact lines at secret-finding locations.
"""
from __future__ import annotations

import difflib
import hashlib
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

from .models import Finding
from .scanners.common import redact_line

FIX_NOTES = {
    "weak-hash-to-sha256": {
        "en": "Switches the algorithm to SHA-256. If this hash protects passwords, SHA-256 is still not enough: use bcrypt, scrypt or Argon2 (manual follow-up). Changing a hash also invalidates previously stored hashes.",
        "ar": "يغيّر الخوارزمية إلى SHA-256. إذا كانت التجزئة تحمي كلمات مرور فإن SHA-256 غير كافٍ: استخدم bcrypt أو scrypt أو Argon2 (متابعة يدوية). كما أن تغيير التجزئة يُبطل القيم المخزنة سابقًا.",
    },
    "jwt-secret-from-env": {
        "en": "Reads the signing key from the server-side JWT_SECRET environment variable. You must set JWT_SECRET in your deployment and rotate the key that was exposed in source.",
        "ar": "يقرأ مفتاح التوقيع من متغير البيئة JWT_SECRET على الخادم. يجب ضبط JWT_SECRET في بيئة النشر وتدوير المفتاح الذي كُشف في الشيفرة.",
    },
    "cors-allowlist-from-env": {
        "en": "Replaces the wildcard with an explicit allowlist read from ALLOWED_ORIGINS (comma-separated). Set it to your real front-end origins.",
        "ar": "يستبدل الرمز العام بقائمة صريحة تُقرأ من ALLOWED_ORIGINS (مفصولة بفواصل). اضبطها على مصادر الواجهة الحقيقية.",
    },
    "innerhtml-to-textcontent": {
        "en": "Renders the value as plain text instead of HTML. If HTML formatting was intended, sanitise it with a vetted library instead.",
        "ar": "يعرض القيمة كنص عادي بدلًا من HTML. وإذا كان تنسيق HTML مقصودًا فاستخدم مكتبة تنقية موثوقة بدلًا من ذلك.",
    },
    "rls-enable": {
        "en": "Enables Row Level Security on the table. With RLS on and no policies, the table is closed to the public API until you add least-privilege policies.",
        "ar": "يفعّل أمان مستوى الصفوف على الجدول. مع تفعيل RLS ودون سياسات يصبح الجدول مغلقًا أمام الواجهة العامة حتى تضيف سياسات بأقل الصلاحيات.",
    },
}


# What a template fix does NOT complete. Shown after applying, in the UI and the Security Passport.
TEMPLATE_FOLLOW_UP = {
    "weak-hash-to-sha256": {
        "en": "If this hash protects passwords, SHA-256 is still not a password hash: migrate to bcrypt, scrypt or Argon2 and plan re-hashing of stored values.",
        "ar": "إذا كانت هذه التجزئة تحمي كلمات مرور فإن SHA-256 ليس خوارزمية لكلمات المرور: انتقل إلى bcrypt أو scrypt أو Argon2 وخطط لإعادة تجزئة القيم المخزنة."},
    "jwt-secret-from-env": {
        "en": "Set JWT_SECRET in the server environment and rotate the key that was exposed in source; existing tokens signed with it remain forgeable until rotation.",
        "ar": "اضبط JWT_SECRET في بيئة الخادم ودوّر المفتاح الذي كُشف في الشيفرة؛ تبقى الرموز الموقعة به قابلة للتزوير حتى التدوير."},
    "cors-allowlist-from-env": {
        "en": "Set ALLOWED_ORIGINS to your real front-end origins; if it is empty, all cross-origin requests are refused and the front-end may stop working.",
        "ar": "اضبط ALLOWED_ORIGINS على مصادر الواجهة الحقيقية؛ إذا كان فارغًا تُرفض كل الطلبات عبر المصادر وقد تتوقف الواجهة عن العمل."},
    "innerhtml-to-textcontent": {
        "en": "Check the page still displays correctly: any intended HTML formatting is now shown as plain text.",
        "ar": "تحقق من أن الصفحة ما زالت تُعرض بشكل صحيح: أي تنسيق HTML مقصود يظهر الآن كنص عادي."},
    "rls-enable": {
        "en": "Add least-privilege policies for this table (for example auth.uid() = customer_id) and apply the migration; with RLS on and no policies, the app cannot read the table through the public API.",
        "ar": "أضف سياسات بأقل الصلاحيات لهذا الجدول (مثل auth.uid() = customer_id) وطبّق الترحيل؛ مع تفعيل RLS ودون سياسات لا يستطيع التطبيق قراءة الجدول عبر الواجهة العامة."},
}


@dataclass
class Proposal:
    id: str
    finding_id: str
    file: str
    kind: str                    # "template" | "ai"
    template: Optional[str]
    base_sha256: str
    new_content: bytes = field(repr=False)
    diff: str = ""
    notes: dict = field(default_factory=dict)
    redact_lines: set = field(default_factory=set)


class RemediationError(ValueError):
    pass


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def safe_path(root: Path, rel: str) -> Path:
    p = (root / rel).resolve()
    if root.resolve() not in p.parents:
        raise RemediationError("Invalid file path.")
    return p


def _rls_enable(line_text: str) -> str:
    return re.sub(r"(?i)disable(\s+row\s+level\s+security)", r"enable\1", line_text, count=1)


_INNER = re.compile(rb"^(?P<lhs>[\s\S]*?)\.innerHTML(?P<op>\s*=)")


def template_applies(template: str, matched: bytes) -> bool:
    """Some rules cover several sinks; a template is offered only for the sink it was reviewed for."""
    if template == "innerhtml-to-textcontent":
        return bool(_INNER.match(matched))
    return True


def build_template_fix(working_root: Path, current: Finding, template: str) -> bytes:
    path = safe_path(working_root, current.file)
    data = path.read_bytes()
    if template == "innerhtml-to-textcontent":
        s, e = current.start_offset, current.end_offset
        if s is None or e is None or not (0 <= s <= e <= len(data)):
            raise RemediationError("Finding location is out of range.")
        seg = data[s:e]
        m = _INNER.match(seg)
        if not m:
            raise RemediationError("This finding is not an innerHTML assignment; no reviewed template applies.")
        return data[:s] + m.group("lhs") + b".textContent" + m.group("op") + seg[m.end():] + data[e:]
    if template == "rls-enable":
        lines = data.decode("utf-8", errors="strict").splitlines(keepends=True)
        idx = current.line - 1
        if not (0 <= idx < len(lines)):
            raise RemediationError("Finding location is out of range.")
        new_line = _rls_enable(lines[idx])
        if new_line == lines[idx]:
            raise RemediationError("Template did not apply.")
        lines[idx] = new_line
        return "".join(lines).encode()
    if current.fix_text is None or current.start_offset is None or current.end_offset is None:
        raise RemediationError("No reviewed fix template is available for this finding.")
    s, e = current.start_offset, current.end_offset
    if not (0 <= s <= e <= len(data)):
        raise RemediationError("Finding location is out of range.")
    return data[:s] + current.fix_text.encode() + data[e:]


def unified_diff(rel: str, old: bytes, new: bytes, redact: set[int] | None = None) -> str:
    """Unified diff with lines at secret locations redacted (line numbers refer to the old file)."""
    redact = redact or set()
    old_lines = old.decode(errors="replace").splitlines(keepends=True)
    new_lines = new.decode(errors="replace").splitlines(keepends=True)
    out = []
    sm = difflib.SequenceMatcher(a=old_lines, b=new_lines, autojunk=False)
    # map new-line index -> old-line index for replaced regions, so '+' lines at secret positions are redacted too
    new_secret: set[int] = set()
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        for k in range(j2 - j1):
            if (i1 + min(k, max(i2 - i1 - 1, 0)) + 1) in redact:
                new_secret.add(j1 + k + 1)
    diff = difflib.unified_diff(old_lines, new_lines, fromfile=f"a/{rel}", tofile=f"b/{rel}", n=2)
    o_ln = n_ln = 0
    for line in diff:
        if line.startswith("@@"):
            m = re.match(r"@@ -(\d+)(?:,\d+)? \+(\d+)", line)
            if m:
                o_ln, n_ln = int(m.group(1)), int(m.group(2))
            out.append(line)
            continue
        if line.startswith("---") or line.startswith("+++"):
            out.append(line)
            continue
        body = line[1:]
        if line.startswith("-"):
            out.append("-" + (redact_line(body) + "\n" if o_ln in redact else body))
            o_ln += 1
        elif line.startswith("+"):
            out.append("+" + (redact_line(body) + "\n" if n_ln in new_secret else body))
            n_ln += 1
        else:
            out.append(" " + (redact_line(body) + "\n" if o_ln in redact else body))
            o_ln += 1
            n_ln += 1
    return "".join(x if x.endswith("\n") else x + "\n" for x in out)


def project_patch(original_root: Path, working_root: Path, secret_locs: dict[str, set[int]]) -> str:
    """Patch of all changes in the working copy relative to the original (secret lines redacted)."""
    parts = []
    for p in sorted(working_root.rglob("*")):
        if not p.is_file() or p.name == ".semgrepignore":
            continue
        rel = p.relative_to(working_root).as_posix()
        o = original_root / rel
        old = o.read_bytes() if o.exists() else b""
        new = p.read_bytes()
        if old != new:
            parts.append(unified_diff(rel, old, new, secret_locs.get(rel, set())))
    return "".join(parts)


def validate_ai_replacement(old_content: str, start_line: int, end_line: int, replacement: str) -> str:
    """Validate an AI-proposed replacement for lines [start_line, end_line] and return the new file text."""
    lines = old_content.splitlines(keepends=True)
    if not (1 <= start_line <= end_line <= len(lines)) or end_line - start_line > 15:
        raise RemediationError("AI proposal targets an invalid or too-large line range.")
    if len(replacement) > 4000 or replacement.count("\n") > 30:
        raise RemediationError("AI proposal is too large to review safely.")
    forbidden = [r"\beval\s*\(", r"child_process", r"\bexec\s*\(", r"https?://", r"new\s+Function", r"process\.exit"]
    original_region = "".join(lines[start_line - 1:end_line])
    for pat in forbidden:
        if re.search(pat, replacement) and not re.search(pat, original_region):
            raise RemediationError("AI proposal introduced a disallowed construct and was rejected.")
    if not replacement.endswith("\n"):
        replacement += "\n"
    return "".join(lines[: start_line - 1]) + replacement + "".join(lines[end_line:])
