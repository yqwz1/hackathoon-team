"""Specific defensive verification tests.

These run ONLY for the controlled demo project, whose working copy is derived exclusively from the
internally maintained, reviewed fixture plus MANA'A's own reviewed fix templates. Uploaded code is
never executed. Tests live in demo/defensive-tests and are executed with Node.js using an argument
list, a minimal environment, resource limits and a short timeout.
"""
from __future__ import annotations

import re
import shutil
from pathlib import Path

from .config import Settings
from .scanners.common import run_tool

# (rule_id, file) -> (test kind, script name, description)
DEFENSIVE_TESTS: dict[tuple[str, str], tuple[str, str, dict]] = {
    ("manaa.crypto.weak-hash-algorithm", "src/server/utils/hash.js"):
        ("node", "hash.test.cjs", {"en": "Loads the patched hash module and checks it produces a 256-bit SHA-256 digest, not MD5.",
                                   "ar": "يحمّل وحدة التجزئة المعدلة ويتحقق أنها تنتج بصمة SHA-256 بطول 256 بت وليس MD5."}),
    ("manaa.xss.dom-inner-html-assignment", "src/client/components/Banner.mjs"):
        ("node", "banner.test.mjs", {"en": "Renders a script-bearing message into a mock element and checks it is stored as inert text, never as HTML.",
                                     "ar": "يعرض رسالة تحتوي على سكربت داخل عنصر تجريبي ويتحقق أنها تُخزن كنص خامل وليس HTML."}),
    ("manaa.secrets.hardcoded-jwt-secret", "src/server/utils/tokens.js"):
        ("node", "tokens.test.cjs", {"en": "Loads the patched token module with a stubbed JWT library and checks the signing key comes from JWT_SECRET, not a literal.",
                                     "ar": "يحمّل وحدة الرموز المعدلة مع مكتبة JWT بديلة ويتحقق أن مفتاح التوقيع يأتي من JWT_SECRET وليس نصًا ثابتًا."}),
    ("manaa.cors.wildcard-origin", "src/server/corsOptions.js"):
        ("node", "cors.test.cjs", {"en": "Loads the patched CORS options and checks an unknown origin is not allowed while a configured origin is.",
                                   "ar": "يحمّل إعدادات CORS المعدلة ويتحقق من رفض مصدر غير معروف وقبول المصدر المُعد."}),
    ("manaa.supabase.rls-disabled", "supabase/migrations/001_init.sql"):
        ("python", "rls", {"en": "Parses the migration and checks every created table has Row Level Security enabled and none is disabled.",
                           "ar": "يحلل ملف الترحيل ويتحقق أن كل جدول مُنشأ مفعّل عليه RLS وأنه لا يوجد تعطيل."}),
}


def available_test(rule_id: str, file: str, source: str) -> dict | None:
    if source != "demo":
        return None
    t = DEFENSIVE_TESTS.get((rule_id, file))
    return {"kind": t[0], "name": t[1], "description": t[2]} if t else None


def _rls_test(working_root: Path, file: str) -> tuple[bool, str]:
    sql = (working_root / file).read_text()
    tables = set(re.findall(r"(?i)create\s+table\s+(?:if\s+not\s+exists\s+)?([\w.]+)", sql))
    enabled = set(re.findall(r"(?i)alter\s+table\s+([\w.]+)\s+enable\s+row\s+level\s+security", sql))
    disabled = set(re.findall(r"(?i)alter\s+table\s+([\w.]+)\s+disable\s+row\s+level\s+security", sql))
    missing = sorted(tables - enabled)
    if disabled:
        return False, f"RLS still disabled on: {', '.join(sorted(disabled))}"
    if missing:
        return False, f"RLS not enabled on: {', '.join(missing)}"
    return True, f"All {len(tables)} tables have RLS enabled."


def run_defensive_test(cfg: Settings, working_root: Path, rule_id: str, file: str, source: str) -> dict | None:
    t = available_test(rule_id, file, source)
    if not t:
        return None
    if t["kind"] == "python":
        ok, detail = _rls_test(working_root, file)
        return {"name": "rls-policy-check", "passed": ok, "detail": detail, "description": t["description"]}
    node = shutil.which("node")
    if not node:
        return {"name": t["name"], "passed": None, "detail": "Node.js is not installed; defensive test could not run.",
                "description": t["description"]}
    script = (cfg.demo_dir / "defensive-tests" / t["name"]).resolve()
    res = run_tool([node, "--no-warnings", str(script), str(working_root.resolve())], working_root, 15, cfg.data_dir / "home")
    if res.timed_out:
        return {"name": t["name"], "passed": False, "detail": "Test timed out.", "description": t["description"]}
    out = (res.stdout.strip().splitlines() or [""])[-1][:300]
    err = (res.stderr.strip().splitlines() or [""])[-1][:300]
    return {"name": t["name"], "passed": res.returncode == 0, "detail": out if res.returncode == 0 else (out or err),
            "description": t["description"]}
