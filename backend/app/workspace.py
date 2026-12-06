"""Isolated per-scan workspaces and project inventory."""
from __future__ import annotations

import hashlib
import shutil
import uuid
from pathlib import Path

from .archive import SKIP_DIRS, SUPPRESSION_FILES
from .config import Settings

LANG_BY_EXT = {
    ".js": "JavaScript", ".mjs": "JavaScript", ".cjs": "JavaScript", ".jsx": "JavaScript (React)",
    ".ts": "TypeScript", ".tsx": "TypeScript (React)", ".sql": "SQL",
}
SEMGREP_IGNORE = "node_modules/\n.git/\ndist/\nbuild/\n.next/\ncoverage/\n"


def new_workspace(cfg: Settings, scan_id: str) -> Path:
    root = cfg.data_dir / "workspaces" / scan_id
    root.mkdir(parents=True, exist_ok=False, mode=0o700)
    return root


def copy_tree_clean(src: Path, dest: Path) -> list[tuple[str, str]]:
    """Copy a project tree without symlinks, dependency folders or scanner-suppression files.
    Returns the files that were intentionally left out, with a reason code (see coverage.REASONS)."""
    src = src.resolve()
    excluded: list[tuple[str, str]] = []
    for path in sorted(src.rglob("*")):
        rel = path.relative_to(src)
        if any(part in SKIP_DIRS for part in rel.parts):
            if path.is_file() and not path.is_symlink():
                excluded.append((rel.as_posix(), "excluded_dir"))
            continue
        if path.is_symlink():
            excluded.append((rel.as_posix(), "excluded_symlink"))
            continue
        if rel.name in SUPPRESSION_FILES:
            excluded.append((rel.as_posix(), "excluded_suppression"))
            continue
        target = dest / rel
        if path.is_dir():
            target.mkdir(parents=True, exist_ok=True)
        elif path.is_file():
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, target)
    return excluded


def write_scanner_controls(project_dir: Path) -> None:
    (project_dir / ".semgrepignore").write_text(SEMGREP_IGNORE)


def iter_project_files(project_dir: Path):
    for path in sorted(project_dir.rglob("*")):
        if not path.is_file() or path.is_symlink():
            continue
        rel = path.relative_to(project_dir)
        if any(part in SKIP_DIRS for part in rel.parts) or rel.name == ".semgrepignore":
            continue
        yield path, rel.as_posix()


def fingerprint(project_dir: Path) -> str:
    """SHA-256 over sorted (relative path, file SHA-256) pairs — stable source fingerprint."""
    h = hashlib.sha256()
    for path, rel in iter_project_files(project_dir):
        h.update(rel.encode())
        h.update(b"\0")
        h.update(hashlib.sha256(path.read_bytes()).hexdigest().encode())
        h.update(b"\n")
    return h.hexdigest()


def inventory(project_dir: Path) -> dict:
    by_lang: dict[str, int] = {}
    total = 0
    unsupported = 0
    for path, rel in iter_project_files(project_dir):
        total += 1
        lang = LANG_BY_EXT.get(path.suffix.lower())
        if lang:
            by_lang[lang] = by_lang.get(lang, 0) + 1
        elif path.name not in {"package.json", "package-lock.json", "yarn.lock"} and not path.name.startswith(".env"):
            unsupported += 1
    return {"total": total, "by_lang": by_lang, "analyzed": sum(by_lang.values()), "unsupported": unsupported}


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:16]}"


def remove_tree(path: Path) -> None:
    shutil.rmtree(path, ignore_errors=True)
