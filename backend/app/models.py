"""Unified data model shared by all engines."""
from __future__ import annotations

from enum import Enum
from typing import Literal, Optional

from pydantic import BaseModel, Field


class Severity(str, Enum):
    critical = "critical"
    high = "high"
    medium = "medium"
    low = "low"
    info = "info"


SEVERITY_ORDER = {"critical": 0, "high": 1, "medium": 2, "low": 3, "info": 4}


class EvidenceStatus(str, Enum):
    """How strongly the evidence supports the finding. Never implies exploitation was proven."""
    tool_reported = "tool_reported"            # a scanner rule matched with high confidence
    potential_weakness = "potential_weakness"  # pattern match that needs human review
    confirmed = "confirmed"                    # corroborated by an independent second engine
    not_assessed = "not_assessed"              # e.g. dependency without resolvable version
    fixed_rechecked = "fixed_rechecked"        # a remediation was applied and a rescan no longer reports it


class RemediationStatus(str, Enum):
    none = "none"
    suggested = "suggested"
    applied = "applied"                        # applied to the isolated working copy
    not_detected_after_fix = "not_detected_after_fix"  # original rule no longer reports it
    verified_by_test = "verified_by_test"      # a specific defensive test passed
    verification_failed = "verification_failed"
    manual_review = "manual_review"


class Finding(BaseModel):
    id: str
    engine: Literal["semgrep", "gitleaks", "detect-secrets", "osv"]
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
    status: EvidenceStatus = EvidenceStatus.tool_reported
    corroborated_by: list[str] = Field(default_factory=list)
    fix_available: bool = False
    fix_kind: Optional[str] = None     # "template" | "manual"
    remediation_status: RemediationStatus = RemediationStatus.none
    is_secret: bool = False
    component_id: Optional[str] = None
    # dependency specifics
    package: Optional[str] = None
    version: Optional[str] = None
    advisory_ids: list[str] = Field(default_factory=list)
    fixed_versions: list[str] = Field(default_factory=list)
    references: list[str] = Field(default_factory=list)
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


class Coverage(BaseModel):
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
