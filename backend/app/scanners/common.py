"""Safe subprocess execution for scanners: argument lists only (never a shell), a minimal
environment without credentials, a hard timeout, and CPU/file-size resource limits."""
from __future__ import annotations

import os
import re
import resource
import subprocess
import time
from dataclasses import dataclass
from pathlib import Path


@dataclass
class RunResult:
    returncode: int
    stdout: str
    stderr: str
    duration_ms: int
    timed_out: bool = False
    missing: bool = False


def _limits(cpu_seconds: int):
    def apply():  # runs in the child before exec
        try:
            resource.setrlimit(resource.RLIMIT_CPU, (cpu_seconds, cpu_seconds + 5))
            resource.setrlimit(resource.RLIMIT_FSIZE, (200 * 1024 * 1024, 200 * 1024 * 1024))
            resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
            # Optional: address-space limits break runtimes that reserve large virtual memory (Semgrep's OCaml core,
            # Gitleaks' Go runtime), so memory is bounded at the container level by default (docker --memory).
            mem_mb = int(os.environ.get("MANAA_SCANNER_MEMORY_MB", "0") or 0)
            if mem_mb > 0:
                resource.setrlimit(resource.RLIMIT_AS, (mem_mb * 1048576, mem_mb * 1048576))
        except (ValueError, OSError):
            pass
        os.setsid()
    return apply


def scanner_env(home: Path) -> dict[str, str]:
    """Minimal environment: no API keys or other secrets from the server process are inherited."""
    env = {
        "PATH": os.environ.get("PATH", "/usr/local/bin:/usr/bin:/bin"),
        "HOME": str(home),
        "LANG": "C.UTF-8",
        "LC_ALL": "C.UTF-8",
        "SEMGREP_SEND_METRICS": "off",
        "SEMGREP_ENABLE_VERSION_CHECK": "0",
        "XDG_CACHE_HOME": str(home / ".cache"),
        "XDG_CONFIG_HOME": str(home / ".config"),
    }
    for k in ("SSL_CERT_FILE", "REQUESTS_CA_BUNDLE"):
        if k in os.environ:
            env[k] = os.environ[k]
    return env


def run_tool(args: list[str], cwd: Path, timeout_s: int, home: Path) -> RunResult:
    assert isinstance(args, list) and all(isinstance(a, str) for a in args)
    home.mkdir(parents=True, exist_ok=True)
    start = time.monotonic()
    try:
        proc = subprocess.Popen(
            args, cwd=str(cwd), stdout=subprocess.PIPE, stderr=subprocess.PIPE, stdin=subprocess.DEVNULL,
            env=scanner_env(home), preexec_fn=_limits(timeout_s + 5), shell=False, text=True,
        )
    except FileNotFoundError:
        return RunResult(127, "", f"{args[0]} not installed", 0, missing=True)
    try:
        out, err = proc.communicate(timeout=timeout_s)
        return RunResult(proc.returncode, out, err, int((time.monotonic() - start) * 1000))
    except subprocess.TimeoutExpired:
        try:
            os.killpg(proc.pid, 9)
        except OSError:
            proc.kill()
        proc.communicate()
        return RunResult(-9, "", "timeout", int((time.monotonic() - start) * 1000), timed_out=True)


_ASSIGN = re.compile(
    r"""(?P<key>(?:[\w.\-]*(?i:secret|key|token|pass|pwd|auth|cred|private|session|dsn|url)[\w.\-]*\s*[:=]|[\w.\-]+\s*=)\s*)"""
    r"""(?P<q>["'`]?)(?P<val>[^"'`\s,;]{4,})(?P=q)""")
_QUOTED = re.compile(r"""(?P<q>["'`])(?P<val>[^"'`]{6,})(?P=q)""")
_LONGTOKEN = re.compile(r"(?<![A-Za-z0-9_*])[A-Za-z0-9+/]{24,}={0,2}")


def mask(value: str) -> str:
    if len(value) <= 4:
        return "****"
    return value[:3] + "*" * min(12, max(4, len(value) - 3))


def redact_line(line: str, secret: str | None = None) -> str:
    """Redact anything that could be a credential. Conservative: over-redaction is acceptable."""
    out = line.rstrip("\n")[:300]
    if secret:
        out = out.replace(secret, mask(secret))
    out = _QUOTED.sub(lambda m: f"{m.group('q')}{mask(m.group('val'))}{m.group('q')}", out)
    out = _ASSIGN.sub(lambda m: f"{m.group('key')}{m.group('q')}{mask(m.group('val'))}{m.group('q')}", out)
    out = _LONGTOKEN.sub(lambda m: mask(m.group(0)), out)
    return out


def read_line(path: Path, line_no: int, context: int = 0) -> list[tuple[int, str]]:
    try:
        lines = path.read_text(errors="replace").splitlines()
    except OSError:
        return []
    lo = max(1, line_no - context)
    hi = min(len(lines), line_no + context)
    return [(i, lines[i - 1]) for i in range(lo, hi + 1)]


def version_of(args: list[str], home: Path) -> str | None:
    r = run_tool(args, Path("/"), 30, home)
    if r.missing or r.returncode != 0:
        return None
    text = (r.stdout or r.stderr).strip().splitlines()
    return text[0].strip() if text else None
