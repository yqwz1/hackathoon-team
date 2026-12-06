"""Evidence-based architecture map.

Components are only created for files that exist. Classification evidence is recorded for each node.
Edges:
  - "import" (confirmed): a relative import/require statement that resolves to a file in the project.
  - "inferred": a client-side fetch("/api/...") whose path prefix matches a server route mount/file name.
Nothing is invented: unresolved imports are ignored, and every inferred edge carries its reason.
"""
from __future__ import annotations

import re
from pathlib import Path, PurePosixPath

from .models import Finding
from .workspace import iter_project_files

CODE_EXT = {".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx"}
_IMPORT = re.compile(r"""(?:import\s[^'"]*?from\s*|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]""")
_FETCH = re.compile(r"""fetch\(\s*[`'"](/api/[\w\-/]*)""")
_MOUNT = re.compile(r"""\.use\(\s*['"](/api/[\w\-/]*)['"]\s*,\s*(\w+)""")


WHY_AR = {
    "SQL / Supabase migration file": "ملف ترحيل SQL أو Supabase",
    "Dependency manifest or lockfile": "بيان اعتماديات أو ملف قفل",
    "Configuration file name": "اسم ملف إعدادات",
    "Auth-related file name or imports an auth library": "اسم ملف متعلق بالمصادقة أو يستورد مكتبة مصادقة",
    "API route path or Express router": "مسار API أو موجّه Express",
    "Imports a database client": "يستورد عميل قاعدة بيانات",
    "React component or client-side path": "مكوّن React أو مسار يعمل في المتصفح",
    "Server-side path or imports Express": "مسار على الخادم أو يستورد Express",
    "Source module": "وحدة من الكود المصدري",
}


def classify(rel: str, text: str) -> tuple[str, str]:
    p = PurePosixPath(rel)
    low = rel.lower()
    name = p.name.lower()
    if p.suffix == ".sql" or "/migrations/" in f"/{low}" or "supabase/" in low:
        return "database", "SQL / Supabase migration file"
    if name in {"package.json", "package-lock.json", "yarn.lock"}:
        return "dependencies", "Dependency manifest or lockfile"
    if name.startswith(".env") or name in {"config.js", "config.ts", "next.config.js", "next.config.mjs", "vite.config.ts", "corsoptions.js"}:
        return "config", "Configuration file name"
    if any(k in low for k in ("auth", "token", "session", "login", "jwt")) or "jsonwebtoken" in text or "next-auth" in text:
        return "auth", "Auth-related file name or imports an auth library"
    if "/api/" in f"/{low}" or "/routes/" in f"/{low}" or re.search(r"(^|/)route\.(t|j)s$", low) or "express.Router" in text:
        return "api", "API route path or Express router"
    if "pg" in re.findall(r"""require\(['"]([^'"]+)['"]\)""", text) or "@supabase/supabase-js" in text or "prisma" in text.lower():
        return "database", "Imports a database client"
    if p.suffix in {".jsx", ".tsx"} or "/client/" in f"/{low}" or "/components/" in f"/{low}" or "/pages/" in f"/{low}" or "/app/" in f"/{low}":
        return "frontend", "React component or client-side path"
    if "/server/" in f"/{low}" or "express" in text:
        return "server", "Server-side path or imports Express"
    return "module", "Source module"


def _resolve(from_rel: str, spec: str, files: set[str]) -> str | None:
    if not spec.startswith("."):
        return None
    base = PurePosixPath(from_rel).parent
    parts: list[str] = []
    for part in (base / spec).parts:
        if part == "..":
            if parts:
                parts.pop()
        elif part != ".":
            parts.append(part)
    cand = "/".join(parts)
    for suffix in ("", ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", "/index.js", "/index.ts", "/index.tsx"):
        if cand + suffix in files:
            return cand + suffix
    return None


def build_map(project_dir: Path, findings: list[Finding], limit: int = 80) -> dict:
    files: dict[str, str] = {}
    for path, rel in iter_project_files(project_dir):
        if path.suffix in CODE_EXT or path.suffix == ".sql" or path.name in {"package.json", "package-lock.json", "yarn.lock"} \
                or path.name.startswith(".env"):
            try:
                files[rel] = path.read_text(errors="replace")[:200_000]
            except OSError:
                continue
    rels = sorted(files)[:limit]
    fileset = set(rels)
    by_file: dict[str, list[Finding]] = {}
    for f in findings:
        by_file.setdefault(f.file, []).append(f)

    nodes, edges = [], []
    mounts: list[tuple[str, str, str]] = []  # (api prefix, mounting file, var name)
    for rel in rels:
        text = files[rel]
        kind, why = classify(rel, text)
        fs = by_file.get(rel, [])
        nodes.append({"id": rel, "label": PurePosixPath(rel).name, "path": rel, "kind": kind, "evidence": why, "evidence_ar": WHY_AR.get(why, why),
                      "findings": [f.id for f in fs],
                      "max_severity": min((f.severity.value for f in fs), key=lambda s: ["critical", "high", "medium", "low", "info"].index(s), default=None)})
        for f in fs:
            f.component_id = rel
        if PurePosixPath(rel).suffix in CODE_EXT:
            for spec in _IMPORT.findall(text):
                target = _resolve(rel, spec, fileset)
                if target and target != rel:
                    edges.append({"id": f"{rel}->{target}", "source": rel, "target": target, "type": "import",
                                  "confirmed": True, "evidence": f"imports '{spec}'", "evidence_ar": f"يستورد '{spec}'"})
            for prefix, var in _MOUNT.findall(text):
                mounts.append((prefix, rel, var))

    # Inferred: client fetch('/api/x') -> route file mounted at /api/x (via app.use + require var)
    route_for_prefix: dict[str, str] = {}
    for prefix, mounting, var in mounts:
        m = re.search(rf"""(?:const|let|var)\s+{re.escape(var)}\s*=\s*require\(\s*['"]([^'"]+)['"]""", files[mounting])
        if m:
            target = _resolve(mounting, m.group(1), fileset)
            if target:
                route_for_prefix[prefix] = target
    for rel in rels:
        for path in _FETCH.findall(files[rel]):
            for prefix, target in route_for_prefix.items():
                if path.startswith(prefix) and target != rel:
                    edges.append({"id": f"{rel}~>{target}", "source": rel, "target": target, "type": "inferred",
                                  "confirmed": False, "evidence": f"client calls '{path}', route mounted at '{prefix}'",
                                  "evidence_ar": f"الواجهة تستدعي '{path}'، والمسار مركّب عند '{prefix}'"})
    # Dependencies manifest is linked to files whose bare imports are declared dependencies (confirmed by both files)
    manifest = next((r for r in rels if PurePosixPath(r).name == "package.json"), None)
    if manifest:
        import json
        try:
            declared = set((json.loads(files[manifest]).get("dependencies") or {}).keys())
        except (ValueError, AttributeError):
            declared = set()
        for rel in rels:
            if PurePosixPath(rel).suffix not in CODE_EXT:
                continue
            used = sorted({s.split("/")[0] if not s.startswith("@") else "/".join(s.split("/")[:2])
                           for s in _IMPORT.findall(files[rel]) if not s.startswith(".")} & declared)
            if used:
                edges.append({"id": f"{rel}=>{manifest}", "source": rel, "target": manifest, "type": "dependency",
                              "confirmed": True, "evidence": "uses declared packages: " + ", ".join(used[:5]),
                              "evidence_ar": "يستخدم حزمًا معلنة: " + "، ".join(used[:5])})
    kinds = sorted({n["kind"] for n in nodes})
    return {"nodes": nodes, "edges": edges, "kinds": kinds, "truncated": len(files) > limit,
            "method": "Static classification of file paths and import statements; no code was executed.",
            "method_ar": "تصنيف بالتحليل الثابت لمسارات الملفات وعبارات الاستيراد؛ ولم يُشغَّل أي كود."}
