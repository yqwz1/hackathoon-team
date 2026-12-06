"""Transparent file coverage derived from the actual scan inventory.

Every discovered file gets exactly ONE primary class, so the classes always add up to the number of discovered
files. Which engines looked at a file is recorded separately: engine scopes overlap (for example, secret scanners
read every text file, including source files that Semgrep also analysed) and that overlap is stated, not hidden.
Counts come from the files themselves and from the engines' own reports (Semgrep's list of scanned paths and parse
errors); nothing is estimated.
"""
from __future__ import annotations

from pathlib import Path

from .models import Coverage, ScannerStatus

SOURCE_EXT = {".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".sql"}
DEPENDENCY_NAMES = {"package.json", "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "npm-shrinkwrap.json"}
CONFIG_EXT = {".json", ".yml", ".yaml", ".toml", ".ini", ".cfg", ".conf", ".config", ".properties", ".example", ".local"}
CONFIG_NAMES = {"Dockerfile", ".npmrc", ".nvmrc", ".editorconfig", ".babelrc", ".eslintrc", ".prettierrc"}

CLASSES = ["source", "configuration", "dependency", "unsupported", "excluded", "skipped"]

# Human-readable reasons (EN / AR). Keys are stable codes stored on each entry.
REASONS = {
    "source_js": ("JavaScript/TypeScript source — analysed by the MANA'A Semgrep rules",
                  "شيفرة JavaScript/TypeScript — حُلّلت بقواعد مناعة في Semgrep"),
    "source_sql": ("SQL migration — analysed by the Semgrep SQL rules and the RLS check",
                   "ملف ترحيل SQL — حُلّل بقواعد SQL في Semgrep وبفحص RLS"),
    "config_env": ("Environment file — checked by the secret scanners only",
                   "ملف متغيرات بيئة — فحصته ماسحات الأسرار فقط"),
    "config_other": ("Configuration file — checked by the secret scanners only (no configuration rules yet)",
                     "ملف إعدادات — فحصته ماسحات الأسرار فقط (لا توجد قواعد للإعدادات بعد)"),
    "dep_manifest": ("Dependency manifest — used to locate the lockfile; also checked for secrets",
                     "بيان الاعتماديات — استُخدم لتحديد ملف القفل، وفُحص بحثًا عن الأسرار"),
    "dep_lockfile": ("Lockfile — exact versions checked against the OSV database; also checked for secrets",
                     "ملف قفل — فُحصت إصداراته الدقيقة مقابل قاعدة OSV، وفُحص بحثًا عن الأسرار"),
    "dep_unsupported": ("Lockfile format not supported yet — dependencies not assessed; checked for secrets",
                        "صيغة ملف القفل غير مدعومة بعد — لم تُقيَّم الاعتماديات؛ وفُحص بحثًا عن الأسرار"),
    "unsupported_text": ("No code rules for this file type (e.g. documentation) — checked by the secret scanners only",
                         "لا توجد قواعد شيفرة لهذا النوع (مثل التوثيق) — فحصته ماسحات الأسرار فقط"),
    "excluded_dir": ("Inside a dependency/build/VCS folder (node_modules, dist, .git …) — excluded by design",
                     "داخل مجلد اعتماديات أو بناء أو تحكم بالإصدارات (node_modules وdist و.git …) — مستبعد عمدًا"),
    "excluded_suppression": ("Scanner-suppression file — removed so a project cannot silence the scanners",
                             "ملف لكتم الماسحات — أُزيل حتى لا يستطيع المشروع إسكات الماسحات"),
    "excluded_symlink": ("Symbolic link — not followed for safety", "رابط رمزي — لا يُتتبَّع لأسباب أمنية"),
    "excluded_type": ("Binary or unsupported file type — not extracted", "ملف ثنائي أو نوع غير مدعوم — لم يُستخرج"),
    "skipped_size": ("Larger than the per-file size limit — not analysed", "أكبر من الحد الأقصى لحجم الملف — لم يُحلَّل"),
    "skipped_parse": ("Semgrep could not parse this file — code rules did not run on it; checked for secrets",
                      "تعذّر على Semgrep تحليل هذا الملف — لم تعمل عليه قواعد الشيفرة؛ وفُحص بحثًا عن الأسرار"),
    "skipped_not_scanned": ("Source file that Semgrep did not report as scanned — not analysed by code rules",
                            "ملف شيفرة لم يُبلغ Semgrep عن فحصه — لم تحلله قواعد الشيفرة"),
}


def classify(rel: str, size: int, max_bytes: int) -> tuple[str, str]:
    name = rel.rsplit("/", 1)[-1]
    suffix = ("." + name.rsplit(".", 1)[-1].lower()) if "." in name.lstrip(".") else ""
    if size > max_bytes:
        return "skipped", "skipped_size"
    if suffix in SOURCE_EXT:
        return "source", "source_sql" if suffix == ".sql" else "source_js"
    if name in DEPENDENCY_NAMES:
        if name == "package.json":
            return "dependency", "dep_manifest"
        return "dependency", "dep_unsupported" if name == "pnpm-lock.yaml" else "dep_lockfile"
    if name.startswith(".env"):
        return "configuration", "config_env"
    if suffix in CONFIG_EXT or name in CONFIG_NAMES or ".config." in name:
        return "configuration", "config_other"
    return "unsupported", "unsupported_text"


def build_coverage(project_dir: Path, files: list[tuple[Path, str]], intake_excluded: list[tuple[str, str]],
                   coverage: Coverage, statuses: dict[str, ScannerStatus], max_bytes: int) -> Coverage:
    sem = statuses.get("semgrep")
    sem_ran = sem is not None and sem.status in ("completed", "partial")
    scanned = set(getattr(sem, "scanned_paths", []) or []) if sem_ran else set()
    errored = set(getattr(sem, "error_paths", []) or []) if sem_ran else set()
    secrets_ok = any(s.status == "completed" for k, s in statuses.items() if k in ("gitleaks", "detect-secrets", "secrets"))
    osv = statuses.get("osv")
    osv_ok = osv is not None and osv.status == "completed"
    rls = statuses.get("manaa-sql")

    entries: list[dict] = []
    for path, rel in files:
        try:
            size = path.stat().st_size
        except OSError:
            size = 0
        cls, reason = classify(rel, size, max_bytes)
        if cls == "source" and sem_ran:
            if rel in errored:
                cls, reason = "skipped", "skipped_parse"
            elif scanned and rel not in scanned:
                cls, reason = "skipped", "skipped_not_scanned"
        engines: list[str] = []
        if cls == "source" and sem_ran:
            engines.append("semgrep")
        if reason == "source_sql" and rls is not None and rls.status == "completed":
            engines.append("manaa-sql")
        if reason == "dep_lockfile" and osv_ok:
            engines.append("osv")
        if cls != "skipped" or reason in ("skipped_parse", "skipped_not_scanned"):
            if secrets_ok:
                engines.append("secrets")
        entries.append({"path": rel, "category": cls, "reason": reason, "scanners": engines})
    for rel, reason in intake_excluded:
        cat = "skipped" if reason.startswith("skipped_") else "excluded"
        entries.append({"path": rel, "category": cat, "reason": reason, "scanners": []})
    for e in entries:
        en, ar = REASONS.get(e["reason"], (e["reason"], e["reason"]))
        e["reason_text"] = {"en": en, "ar": ar}
    entries.sort(key=lambda e: (CLASSES.index(e["category"]), e["path"]))

    breakdown = {c: sum(1 for e in entries if e["category"] == c) for c in CLASSES}
    coverage.entries = entries
    coverage.breakdown = breakdown
    coverage.discovered_total = len(entries)
    assert sum(breakdown.values()) == coverage.discovered_total
    # Legacy fields keep their meaning: files present in the workspace / files analysed by code rules.
    coverage.files_total = len(files)
    coverage.files_analyzed = breakdown["source"]
    coverage.unsupported_files = breakdown["unsupported"]
    coverage.skipped_files = [e["path"] for e in entries if e["category"] == "skipped"]
    coverage.scanner_scope = [
        {"engine": "semgrep", "files": sum(1 for e in entries if "semgrep" in e["scanners"]),
         "status": sem.status if sem else "not_run"},
        {"engine": "manaa-sql", "files": sum(1 for e in entries if "manaa-sql" in e["scanners"]),
         "status": rls.status if rls else "not_run"},
        {"engine": "secrets", "files": sum(1 for e in entries if "secrets" in e["scanners"]),
         "status": "completed" if secrets_ok else "not_completed"},
        {"engine": "osv", "files": sum(1 for e in entries if "osv" in e["scanners"]),
         "status": osv.status if osv else "not_run"},
    ]
    return coverage


def intake_reason(rel: str, note: str = "") -> str:
    """Reason code for a file the safe ZIP extractor did not extract."""
    from .archive import SKIP_DIRS, SUPPRESSION_FILES
    parts = rel.split("/")
    if "size limit" in note:
        return "skipped_size"
    if any(p in SKIP_DIRS for p in parts[:-1]):
        return "excluded_dir"
    if parts[-1] in SUPPRESSION_FILES:
        return "excluded_suppression"
    return "excluded_type"


def reason_text(code: str, lang: str) -> str:
    en, ar = REASONS.get(code, (code, code))
    return ar if lang == "ar" else en
