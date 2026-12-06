"""Unified data model shared by all engines."""
from __future__ import annotations

from enum import Enum
from typing import Literal, Optional

from pydantic import BaseModel, Field, computed_field, field_validator


class Severity(str, Enum):
    critical = "critical"
    high = "high"
    medium = "medium"
    low = "low"
    info = "info"


SEVERITY_ORDER = {"critical": 0, "high": 1, "medium": 2, "low": 3, "info": 4}


class EvidenceStatus(str, Enum):
    """How strongly the evidence supports that the weakness exists. None of these means an exploit was demonstrated."""
    scanner_reported = "scanner_reported"              # one engine, high-confidence rule
    corroborated = "corroborated"                      # two independent engines flag the same location (still unverified)
    potential_weakness = "potential_weakness"          # medium-confidence pattern; needs human review
    manual_review_required = "manual_review_required"  # low-confidence or context-dependent; a person must decide
    independently_verified = "independently_verified"  # a reviewed functional test demonstrated the weakness (controlled demo only)
    not_assessed = "not_assessed"                      # could not be checked (e.g. dependency without exact version)


class RemediationStatus(str, Enum):
    none = "none"                                        # open, no reviewed fix template
    fix_suggested = "fix_suggested"                      # a reviewed template fix is available
    fix_applied = "fix_applied"                          # applied to the isolated working copy, not yet rechecked
    still_detected = "still_detected"                    # rescan: original rule still reports it
    not_detected_after_fix = "not_detected_after_fix"    # rescan: original rule no longer reports it (static evidence only)
    functional_test_passed = "functional_test_passed"    # a specific defensive functional test passed (controlled demo only)
    functional_test_failed = "functional_test_failed"    # the defensive functional test failed
    manual_verification_required = "manual_verification_required"  # no template/test: a person must fix and verify


class Finding(BaseModel):
    id: str
    engine: Literal["semgrep", "manaa-sql", "gitleaks", "detect-secrets", "osv"]
    rule_id: str
    category: str
    title: str
    severity: Severity
    confidence: str = "medium"
    file: str
    line: int = 0
    end_line: int = 0
    evidence: str = ""                 # always redacted for secrets
    message: str = ""
    cwe: Optional[str] = None
    owasp: Optional[str] = None
    status: EvidenceStatus = EvidenceStatus.scanner_reported
    corroborated_by: list[str] = Field(default_factory=list)
    fix_available: bool = False
    fix_kind: Optional[str] = None     # "template" | "manual"

    @field_validator("owasp")
    @classmethod
    def _owasp_label(cls, v: Optional[str]) -> Optional[str]:
        # "A03:2021 - Injection" -> "A03:2021 Injection" (no hyphen used as a separator in the interface)
        return " ".join(v.replace(" - ", " ").split()) if v else v
    remediation_status: RemediationStatus = RemediationStatus.none
    is_secret: bool = False
    follow_up: Optional[str] = None    # manual steps still required after an applied template fix
    component_id: Optional[str] = None
    # dependency specifics
    package: Optional[str] = None
    version: Optional[str] = None
    advisory_ids: list[str] = Field(default_factory=list)
    fixed_versions: list[str] = Field(default_factory=list)
    references: list[str] = Field(default_factory=list)
    # evidence analysis and human review
    title_ar: Optional[str] = None     # evidence-specific Arabic title (overrides the rule title)
    details: dict = Field(default_factory=dict)   # structured evidence parsed from the source (e.g. RLS policy command/roles)
    review: Optional[dict] = None      # human review decision: {status, note, at, updated_at} — never an automated status
    # internal (not serialised to clients)
    start_offset: Optional[int] = Field(default=None, exclude=True)
    end_offset: Optional[int] = Field(default=None, exclude=True)
    fix_text: Optional[str] = Field(default=None, exclude=True)


class ScannerStatus(BaseModel):
    name: str
    engine: str
    version: Optional[str] = None
    status: Literal["completed", "unavailable", "failed", "timeout", "skipped", "partial"]
    detail: str = ""
    duration_ms: int = 0
    findings: int = 0
    scanned_paths: list[str] = Field(default_factory=list, exclude=True)   # internal: engine-reported scanned files
    error_paths: list[str] = Field(default_factory=list, exclude=True)     # internal: files the engine failed on

    @computed_field
    @property
    def detail_ar(self) -> str:
        from .i18n import ar
        return ar(self.detail) or ""


class Coverage(BaseModel):
    discovered_total: int = 0          # every file seen at intake, including intentionally excluded ones
    breakdown: dict[str, int] = Field(default_factory=dict)   # mutually exclusive primary classes; sums to discovered_total
    entries: list[dict] = Field(default_factory=list)         # one row per discovered file: path, category, reason, scanners
    scanner_scope: list[dict] = Field(default_factory=list)   # per-engine file counts (may overlap; explained)
    files_total: int = 0
    files_analyzed: int = 0
    files_by_language: dict[str, int] = Field(default_factory=dict)
    unsupported_files: int = 0
    skipped_files: list[str] = Field(default_factory=list)
    dependency_manifests: list[str] = Field(default_factory=list)
    lockfiles: list[str] = Field(default_factory=list)
    dependencies_total: int = 0
    dependencies_resolved: int = 0
    dependency_coverage: Literal["complete", "incomplete", "none", "unavailable"] = "none"
    notes: list[str] = Field(default_factory=list)

    @computed_field
    @property
    def notes_ar(self) -> list[str]:
        from .i18n import ar
        return [ar(n) or "" for n in self.notes]
