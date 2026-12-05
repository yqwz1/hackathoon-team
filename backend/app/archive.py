"""Defensive ZIP extraction.

Threats handled: path traversal (absolute paths, "..", drive letters, backslashes), symbolic links,
special files, archive bombs (total size, per-file size, compression ratio, entry count), duplicate
entries, encrypted entries, and scanner-suppression files planted in uploads.
Nothing extracted is ever executed.
"""
from __future__ import annotations

import stat
import zipfile
from dataclasses import dataclass, field
from pathlib import Path, PurePosixPath

from .config import Settings

# Files that could suppress or alter scanner behaviour; dropped from uploads.
SUPPRESSION_FILES = {".semgrepignore", ".gitleaksignore", ".gitleaks.toml", ".secrets.baseline", ".semgrep.yml"}
SKIP_DIRS = {"node_modules", ".git", "dist", "build", ".next", "coverage", ".turbo", ".vercel", ".cache"}
TEXT_EXTENSIONS = {
    ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx", ".json", ".sql", ".env", ".yml", ".yaml", ".toml",
    ".md", ".txt", ".html", ".css", ".lock", ".example", ".local", ".config", ".graphql", ".prisma",
}
TEXT_NAMES = {"package.json", "package-lock.json", "yarn.lock", "pnpm-lock.yaml", ".env", "Dockerfile", ".npmrc"}


class ArchiveError(ValueError):
    """Raised when an upload violates a safety limit. Message is safe to show to users."""


@dataclass
class ExtractionReport:
    extracted: list[str] = field(default_factory=list)
    skipped: list[str] = field(default_factory=list)
    total_bytes: int = 0


def _safe_member_path(name: str) -> PurePosixPath | None:
    if not name or "\x00" in name:
        raise ArchiveError("Archive contains an invalid entry name.")
    norm = name.replace("\\", "/")
    p = PurePosixPath(norm)
    if p.is_absolute() or norm.startswith("/") or (len(norm) > 1 and norm[1] == ":"):
        raise ArchiveError("Archive contains an absolute path entry (path traversal attempt).")
    if any(part == ".." for part in p.parts):
        raise ArchiveError("Archive contains a '..' path entry (path traversal attempt).")
    parts = [x for x in p.parts if x not in ("", ".")]
    if not parts:
        return None
    return PurePosixPath(*parts)


def _is_wanted(rel: PurePosixPath) -> bool:
    if any(part in SKIP_DIRS for part in rel.parts[:-1]):
        return False
    if rel.name in SUPPRESSION_FILES:
        return False
    if rel.name in TEXT_NAMES or rel.name.startswith(".env"):
        return True
    return rel.suffix.lower() in TEXT_EXTENSIONS


def safe_extract_zip(zip_path: Path, dest: Path, cfg: Settings) -> ExtractionReport:
    dest = dest.resolve()
    dest.mkdir(parents=True, exist_ok=True)
    report = ExtractionReport()
    if zip_path.stat().st_size > cfg.max_upload_bytes:
        raise ArchiveError("Upload exceeds the maximum allowed size.")
    try:
        zf = zipfile.ZipFile(zip_path)
    except zipfile.BadZipFile as exc:
        raise ArchiveError("The upload is not a valid ZIP archive.") from exc

    with zf:
        infos = zf.infolist()
        if len(infos) > cfg.max_file_count:
            raise ArchiveError(f"Archive contains more than {cfg.max_file_count} entries.")
        declared_total = sum(i.file_size for i in infos)
        if declared_total > cfg.max_uncompressed_bytes:
            raise ArchiveError("Archive expands beyond the maximum allowed uncompressed size.")
        seen: set[str] = set()
        for info in infos:
            rel = _safe_member_path(info.filename)
            if rel is None or info.is_dir():
                continue
            mode = (info.external_attr >> 16) & 0xFFFF
            if mode and (stat.S_ISLNK(mode) or not (stat.S_ISREG(mode) or stat.S_IFMT(mode) == 0)):
                raise ArchiveError("Archive contains a symbolic link or special file, which is not allowed.")
            if info.flag_bits & 0x1:
                raise ArchiveError("Encrypted archive entries are not supported.")
            key = str(rel).lower()
            if key in seen:
                raise ArchiveError("Archive contains duplicate entries.")
            seen.add(key)
            if info.file_size > cfg.max_single_file_bytes:
                report.skipped.append(f"{rel} (exceeds per-file size limit)")
                continue
            if info.compress_size > 0 and info.file_size / max(info.compress_size, 1) > cfg.max_compression_ratio and info.file_size > 1024 * 1024:
                raise ArchiveError("Archive entry has a suspicious compression ratio (possible archive bomb).")
            if not _is_wanted(rel):
                report.skipped.append(str(rel))
                continue
            target = (dest / rel).resolve()
            if dest not in target.parents:
                raise ArchiveError("Archive entry resolves outside the workspace.")
            target.parent.mkdir(parents=True, exist_ok=True)
            # Stream with an actual byte counter: do not trust declared sizes.
            written = 0
            with zf.open(info) as src, open(target, "wb") as out:
                while True:
                    chunk = src.read(64 * 1024)
                    if not chunk:
                        break
                    written += len(chunk)
                    report.total_bytes += len(chunk)
                    if written > cfg.max_single_file_bytes or report.total_bytes > cfg.max_uncompressed_bytes:
                        out.close()
                        target.unlink(missing_ok=True)
                        raise ArchiveError("Archive expands beyond the allowed size (possible archive bomb).")
                    out.write(chunk)
            target.chmod(0o600)
            report.extracted.append(str(rel))
    if not report.extracted:
        raise ArchiveError("The archive contains no supported source files.")
    return report
