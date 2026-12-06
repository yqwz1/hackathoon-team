"""Runtime configuration. Every value comes from environment variables with secure defaults."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_DIR = BACKEND_DIR.parent


def _bool(name: str, default: bool) -> bool:
    v = os.environ.get(name)
    if v is None or v == "":
        return default
    return v.strip().lower() in {"1", "true", "yes", "on"}


def _int(name: str, default: int) -> int:
    v = os.environ.get(name)
    try:
        return int(v) if v not in (None, "") else default
    except ValueError:
        return default


@dataclass
class Settings:
    # AI
    anthropic_api_key: str = field(default_factory=lambda: os.environ.get("ANTHROPIC_API_KEY", ""))
    anthropic_model: str = field(default_factory=lambda: os.environ.get("ANTHROPIC_MODEL", "claude-sonnet-5-5"))
    ai_enabled: bool = field(default_factory=lambda: _bool("AI_ENABLED", True))
    # Provider selection: "gemini" | "anthropic" | "none". Empty = whichever provider has a key (Gemini first).
    ai_provider_setting: str = field(default_factory=lambda: os.environ.get("AI_PROVIDER", "").strip().lower())
    gemini_api_key: str = field(default_factory=lambda: os.environ.get("GEMINI_API_KEY", ""))
    # Stable Flash-Lite model listed as "Free of charge" on the Gemini API free tier (verified 6 Dec 2026).
    gemini_model: str = field(default_factory=lambda: os.environ.get("GEMINI_MODEL", "gemini-3.1-flash-lite").strip())
    # The Gemini free tier may use submitted content to improve Google's products, so by default only the bundled
    # synthetic demo projects may be sent to it (uploads never are).
    ai_demo_only: bool = field(default_factory=lambda: _bool("AI_DEMO_ONLY", True))
    ai_rpm_limit: int = field(default_factory=lambda: _int("AI_RPM_LIMIT", 8))          # server-wide requests per minute
    ai_concurrency: int = field(default_factory=lambda: max(1, _int("AI_CONCURRENCY", 2)))
    ai_timeout_s: int = field(default_factory=lambda: _int("AI_TIMEOUT_SECONDS", 25))
    ai_max_output_tokens: int = field(default_factory=lambda: _int("AI_MAX_OUTPUT_TOKENS", 1200))
    ai_daily_request_limit: int = field(default_factory=lambda: _int("AI_DAILY_REQUEST_LIMIT", 200))
    ai_session_request_limit: int = field(default_factory=lambda: _int("AI_SESSION_REQUEST_LIMIT", 25))

    # Uploads (disabled by default: public deployments serve the controlled demo only)
    public_uploads_enabled: bool = field(default_factory=lambda: _bool("PUBLIC_UPLOADS_ENABLED", False))
    max_upload_bytes: int = field(default_factory=lambda: _int("MAX_UPLOAD_BYTES", 10 * 1024 * 1024))
    max_uncompressed_bytes: int = field(default_factory=lambda: _int("MAX_UNCOMPRESSED_BYTES", 50 * 1024 * 1024))
    max_file_count: int = field(default_factory=lambda: _int("MAX_FILE_COUNT", 2000))
    max_single_file_bytes: int = field(default_factory=lambda: _int("MAX_SINGLE_FILE_BYTES", 2 * 1024 * 1024))
    max_compression_ratio: int = field(default_factory=lambda: _int("MAX_COMPRESSION_RATIO", 100))

    # Scanning
    scan_timeout_s: int = field(default_factory=lambda: _int("SCAN_TIMEOUT_SECONDS", 120))
    # Run scanners one after another (lower peak memory, e.g. 512 MB hosting plans) instead of in parallel.
    scan_sequential: bool = field(default_factory=lambda: _bool("SCAN_SEQUENTIAL", False))
    # Scans (and fix rescans) allowed to run at once; extra scans wait in the queue. 1 on 512 MB hosts.
    max_concurrent_scans: int = field(default_factory=lambda: max(1, _int("MAX_CONCURRENT_SCANS", 2)))
    osv_enabled: bool = field(default_factory=lambda: _bool("OSV_ENABLED", True))
    osv_timeout_s: int = field(default_factory=lambda: _int("OSV_TIMEOUT_SECONDS", 15))

    # Retention / limits
    retention_minutes: int = field(default_factory=lambda: _int("RETENTION_MINUTES", 60))
    rate_limit_per_minute: int = field(default_factory=lambda: _int("RATE_LIMIT_PER_MINUTE", 300))
    scan_rate_limit_per_minute: int = field(default_factory=lambda: _int("SCAN_RATE_LIMIT_PER_MINUTE", 6))
    max_scans_per_session: int = field(default_factory=lambda: _int("MAX_SCANS_PER_SESSION", 20))

    data_dir: Path = field(default_factory=lambda: Path(os.environ.get("MANAA_DATA_DIR", "/tmp/manaa-data")))
    rules_dir: Path = field(default_factory=lambda: Path(os.environ.get("MANAA_RULES_DIR", str(BACKEND_DIR / "rules"))))
    demo_dir: Path = field(default_factory=lambda: Path(os.environ.get("MANAA_DEMO_DIR", str(REPO_DIR / "demo"))))
    frontend_dist: Path = field(default_factory=lambda: Path(os.environ.get("MANAA_FRONTEND_DIST", str(REPO_DIR / "frontend" / "dist"))))
    gitleaks_bin: str = field(default_factory=lambda: os.environ.get("GITLEAKS_BIN", "gitleaks"))
    semgrep_bin: str = field(default_factory=lambda: os.environ.get("SEMGREP_BIN", "semgrep"))

    @property
    def ai_provider(self) -> str:
        """The provider actually in use. Never switches provider or model on its own."""
        if not self.ai_enabled:
            return "none"
        p = self.ai_provider_setting
        if p == "gemini":
            return "gemini" if self.gemini_api_key.strip() else "none"
        if p == "anthropic":
            return "anthropic" if self.anthropic_api_key.strip() else "none"
        if p in ("none", "off", "disabled"):
            return "none"
        if self.gemini_api_key.strip():
            return "gemini"
        if self.anthropic_api_key.strip():
            return "anthropic"
        return "none"

    @property
    def ai_available(self) -> bool:
        return self.ai_provider != "none"

    @property
    def ai_model(self) -> str | None:
        return {"gemini": self.gemini_model, "anthropic": self.anthropic_model}.get(self.ai_provider)

    @property
    def ai_provider_label(self) -> str | None:
        return {"gemini": "Google Gemini", "anthropic": "Anthropic Claude"}.get(self.ai_provider)

    @property
    def ai_free_tier(self) -> bool:
        return self.ai_provider == "gemini"

    @property
    def ruleset_version(self) -> str:
        try:
            return (self.rules_dir / "VERSION").read_text().strip()
        except OSError:
            return "unknown"


settings = Settings()


def reload_settings() -> Settings:
    global settings
    settings = Settings()
    return settings
