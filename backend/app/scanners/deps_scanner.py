"""Dependency intelligence: parse npm lockfiles (no installs, no scripts) and query the OSV API
(fixed endpoint https://api.osv.dev) with exact resolved versions."""
from __future__ import annotations

import json
import re
import time
from pathlib import Path
from typing import Callable, Optional

import httpx

from ..config import Settings
from ..models import Coverage, EvidenceStatus, Finding, ScannerStatus, Severity

OSV_QUERYBATCH = "https://api.osv.dev/v1/querybatch"
OSV_VULN = "https://api.osv.dev/v1/vulns/{}"
_SAFE_ID = re.compile(r"^[A-Za-z0-9._:\-]{3,64}$")

Pkg = tuple[str, str, str]  # (name, version, source lockfile)


def parse_package_lock(path: Path, rel: str) -> list[Pkg]:
    data = json.loads(path.read_text())
    pkgs: dict[tuple[str, str], Pkg] = {}
    if isinstance(data.get("packages"), dict):  # lockfileVersion 2/3
        for key, meta in data["packages"].items():
            if not key or not isinstance(meta, dict) or meta.get("link"):
                continue
            name = meta.get("name") or key.split("node_modules/")[-1]
            ver = meta.get("version")
            if name and isinstance(ver, str):
                pkgs[(name, ver)] = (name, ver, rel)
    elif isinstance(data.get("dependencies"), dict):  # lockfileVersion 1
        def walk(deps: dict):
            for name, meta in deps.items():
                if isinstance(meta, dict) and isinstance(meta.get("version"), str):
                    pkgs[(name, meta["version"])] = (name, meta["version"], rel)
                    walk(meta.get("dependencies", {}) or {})
        walk(data["dependencies"])
    return list(pkgs.values())


_YARN_HDR = re.compile(r'^"?(@?[^@\s"]+)@')


def parse_yarn_lock(path: Path, rel: str) -> list[Pkg]:
    pkgs: dict[tuple[str, str], Pkg] = {}
    name = None
    for line in path.read_text().splitlines():
        if line and not line.startswith(" ") and not line.startswith("#"):
            m = _YARN_HDR.match(line)
            name = m.group(1) if m else None
        elif name and line.strip().startswith("version "):
            ver = line.strip().split(" ", 1)[1].strip('"')
            pkgs[(name, ver)] = (name, ver, rel)
    return list(pkgs.values())


def collect_dependencies(project_dir: Path, coverage: Coverage) -> list[Pkg]:
    pkgs: list[Pkg] = []
    manifests_without_lock = 0
    for manifest in sorted(project_dir.rglob("package.json")):
        rel_dir = manifest.parent.relative_to(project_dir)
        if "node_modules" in rel_dir.parts:
            continue
        coverage.dependency_manifests.append((rel_dir / "package.json").as_posix())
        lock = manifest.parent / "package-lock.json"
        yarn = manifest.parent / "yarn.lock"
        try:
            if lock.exists():
                rel = (rel_dir / "package-lock.json").as_posix()
                coverage.lockfiles.append(rel)
                pkgs += parse_package_lock(lock, rel)
            elif yarn.exists():
                rel = (rel_dir / "yarn.lock").as_posix()
                coverage.lockfiles.append(rel)
                pkgs += parse_yarn_lock(yarn, rel)
            else:
                manifests_without_lock += 1
                try:
                    m = json.loads(manifest.read_text())
                    n = len(m.get("dependencies", {}) or {}) + len(m.get("devDependencies", {}) or {})
                except (json.JSONDecodeError, AttributeError):
                    n = 0
                coverage.dependencies_total += n
                coverage.notes.append(
                    f"{(rel_dir / 'package.json').as_posix()}: no lockfile, so {n} declared dependencies have no exact "
                    "resolved versions and were not assessed.")
        except (json.JSONDecodeError, OSError, UnicodeDecodeError):
            coverage.notes.append(f"Could not parse the lockfile next to {(rel_dir / 'package.json').as_posix()}.")
            manifests_without_lock += 1
    if any(project_dir.rglob("pnpm-lock.yaml")):
        coverage.notes.append("pnpm-lock.yaml found but pnpm lockfiles are not supported yet; not assessed.")
        manifests_without_lock += 1
    coverage.dependencies_total += len(pkgs)
    coverage.dependencies_resolved = len(pkgs)
    if not coverage.dependency_manifests:
        coverage.dependency_coverage = "none"
    elif manifests_without_lock or not pkgs:
        coverage.dependency_coverage = "incomplete"
    else:
        coverage.dependency_coverage = "complete"
    return pkgs


def _severity_from_osv(vuln: dict) -> Severity:
    label = (vuln.get("database_specific") or {}).get("severity", "")
    label = str(label).lower()
    return {"critical": Severity.critical, "high": Severity.high, "moderate": Severity.medium,
            "medium": Severity.medium, "low": Severity.low}.get(label, Severity.medium)


def _fixed_versions(vuln: dict, name: str) -> list[str]:
    out = []
    for aff in vuln.get("affected", []):
        if (aff.get("package") or {}).get("name") != name:
            continue
        for rng in aff.get("ranges", []):
            for ev in rng.get("events", []):
                if "fixed" in ev:
                    out.append(str(ev["fixed"]))
    return sorted(set(out))


HttpPost = Callable[[str, dict], dict]
HttpGet = Callable[[str], dict]


def _default_client(timeout: int):
    client = httpx.Client(timeout=timeout, follow_redirects=False, headers={"User-Agent": "MANAA-security-scanner"})

    def post(url: str, body: dict) -> dict:
        assert url == OSV_QUERYBATCH
        r = client.post(url, json=body)
        r.raise_for_status()
        return r.json()

    def get(url: str) -> dict:
        assert url.startswith("https://api.osv.dev/v1/vulns/")
        r = client.get(url)
        r.raise_for_status()
        return r.json()
    return client, post, get


def run_osv(project_dir: Path, cfg: Settings, coverage: Coverage,
            post: Optional[HttpPost] = None, get: Optional[HttpGet] = None) -> tuple[list[Finding], ScannerStatus]:
    start = time.monotonic()
    pkgs = collect_dependencies(project_dir, coverage)
    st = ScannerStatus(name="Dependency intelligence", engine="osv", version="OSV API v1", status="completed")
    if not pkgs:
        st.status = "skipped"
        st.detail = "No supported lockfile with resolved versions was found." if coverage.dependency_manifests \
            else "No package.json found."
        return [], st
    if not cfg.osv_enabled:
        st.status, st.detail = "skipped", "OSV lookups are disabled by configuration (OSV_ENABLED=false)."
        coverage.dependency_coverage = "unavailable"
        return [], st
    client = None
    if post is None or get is None:
        client, post, get = _default_client(cfg.osv_timeout_s)
    findings: list[Finding] = []
    try:
        pkgs = pkgs[:1000]
        resp = post(OSV_QUERYBATCH, {"queries": [
            {"package": {"name": n, "ecosystem": "npm"}, "version": v} for n, v, _ in pkgs]})
        details: dict[str, dict] = {}
        for (name, ver, lock), res in zip(pkgs, resp.get("results", [])):
            ids = [v.get("id") for v in (res or {}).get("vulns", []) if _SAFE_ID.match(str(v.get("id", "")))]
            for vid in ids[:10]:
                if vid not in details and len(details) < 60:
                    details[vid] = get(OSV_VULN.format(vid))
                vuln = details.get(vid, {"id": vid})
                aliases = [a for a in vuln.get("aliases", []) if isinstance(a, str)]
                refs = [r.get("url") for r in vuln.get("references", []) if str(r.get("url", "")).startswith("https://")]
                cwe = None
                cwes = (vuln.get("database_specific") or {}).get("cwe_ids") or []
                if cwes:
                    cwe = str(cwes[0])
                findings.append(Finding(
                    id="", engine="osv", rule_id=f"osv.{vid}", category="vulnerable-dependency",
                    title=(vuln.get("summary") or f"Known vulnerability in {name}")[:200],
                    severity=_severity_from_osv(vuln), confidence="high", file=lock, line=0,
                    evidence=f"{name}@{ver}", message=(vuln.get("details") or "")[:600], cwe=cwe,
                    owasp="A06:2021 - Vulnerable and Outdated Components", status=EvidenceStatus.scanner_reported,
                    package=name, version=ver, advisory_ids=[vid] + aliases[:4],
                    fixed_versions=_fixed_versions(vuln, name), references=refs[:5], fix_kind="manual",
                ))
    except Exception as exc:  # network failure, HTTP error, malformed data
        st.status = "unavailable"
        st.detail = f"The OSV vulnerability database could not be reached ({type(exc).__name__}). Dependency risk was NOT assessed."
        coverage.dependency_coverage = "unavailable"
        findings = []
    finally:
        if client is not None:
            client.close()
    st.duration_ms = int((time.monotonic() - start) * 1000)
    st.findings = len(findings)
    return findings, st
