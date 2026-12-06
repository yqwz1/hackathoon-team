export type Severity = "critical" | "high" | "medium" | "low" | "info";
export type EvidenceStatus = "scanner_reported" | "corroborated" | "potential_weakness" | "manual_review_required" | "independently_verified" | "not_assessed";
export type RemediationStatus =
  | "none" | "fix_suggested" | "fix_applied" | "still_detected" | "not_detected_after_fix" | "functional_test_passed" | "functional_test_failed" | "manual_verification_required";
export const EVIDENCE_STATUSES: EvidenceStatus[] = ["independently_verified", "corroborated", "scanner_reported", "potential_weakness", "manual_review_required", "not_assessed"];
export const REMEDIATION_STATUSES: RemediationStatus[] = ["fix_suggested", "fix_applied", "not_detected_after_fix", "functional_test_passed", "still_detected", "functional_test_failed", "manual_verification_required"];

export interface Finding {
  id: string; engine: string; rule_id: string; category: string; title: string; title_ar?: string | null;
  severity: Severity; confidence: string; file: string; line: number; end_line: number; evidence: string;
  message: string; cwe?: string | null; cwe_url?: string | null; owasp?: string | null; status: EvidenceStatus;
  corroborated_by: string[]; fix_available: boolean; fix_kind?: string | null; remediation_status: RemediationStatus;
  is_secret: boolean; follow_up?: string | null; component_id?: string | null; package?: string | null; version?: string | null;
  advisory_ids: string[]; fixed_versions: string[]; references: string[]; defensive_test_available: boolean;
  verification?: Verification | null;
  details?: Record<string, unknown>; review?: Review | null;
  functional_test?: FunctionalState; static_recheck?: "not_rechecked" | "still_detected" | "not_detected";
}
export type FunctionalState = "not_run" | "passed" | "failed" | "not_available";
export type ReviewStatus = "confirmed_issue" | "intended_behavior" | "false_positive" | "accepted_risk" | "needs_investigation";
export const REVIEW_STATUSES: ReviewStatus[] = ["confirmed_issue", "intended_behavior", "false_positive", "accepted_risk", "needs_investigation"];
export interface Review { status: ReviewStatus; note: string; at: string; updated_at: string; decided_by: string; history: { status: ReviewStatus; note: string; updated_at: string }[] }
export interface ReviewCounts { reviewed: number; pending: number; by_status: Record<ReviewStatus, number> }
export interface CoverageEntry { path: string; category: CoverageClass; reason: string; reason_text?: { en: string; ar: string }; scanners: string[] }
export type CoverageClass = "source" | "configuration" | "dependency" | "unsupported" | "excluded" | "skipped";
export const COVERAGE_CLASSES: CoverageClass[] = ["source", "configuration", "dependency", "unsupported", "excluded", "skipped"];
export interface TestResult { name: string; passed: boolean | null; detail: string; description: Record<string, string> }
export interface Verification {
  baseline_test?: TestResult | null; rescan_ms: number; still_detected: boolean; kind: string; at: string;
  defensive_test?: { name: string; passed: boolean | null; detail: string; description: Record<string, string> } | null;
  new_findings_in_file: { rule_id: string; line: number }[];
}
export interface ScannerStatus { name: string; engine: string; version?: string | null; status: string; detail: string; detail_ar?: string; duration_ms: number; findings: number; }
export interface Coverage {
  discovered_total?: number; breakdown?: Record<CoverageClass, number>; entries?: CoverageEntry[];
  scanner_scope?: { engine: string; files: number; status: string }[];
  files_total: number; files_analyzed: number; files_by_language: Record<string, number>; unsupported_files: number;
  dependency_manifests: string[]; lockfiles: string[]; dependencies_total: number; dependencies_resolved: number;
  dependency_coverage: string; notes: string[]; notes_ar?: string[];
}
export interface ScanSummary {
  id: string; project_name: string; source: string; demo_id?: string | null; status: string; stage: string;
  stages_done: string[]; created_at: string; completed_at?: string | null; error?: string | null; findings_total: number;
  server_time?: string; reused?: boolean;
}
export interface ScanDetail extends ScanSummary {
  fingerprint?: string; duration_ms?: number; findings?: Finding[]; by_severity?: Record<Severity, number>;
  scanners?: ScannerStatus[]; coverage?: Coverage; ruleset_version?: string;
  remediation?: { applied: number; functional_test_passed: number; not_detected_after_fix: number; failed: number; independently_verified: number; fixable: number;
    functional_tests: Record<FunctionalState, number>; static_recheck: Record<"not_rechecked" | "still_detected" | "not_detected", number> };
  reviews?: ReviewCounts;
}
export interface Explanation {
  detected: string; why: string; evidence: string[]; remediation: string[]; verification: string[]; limitations_list: string[];
  context_required: boolean; context_question?: string | null;
  finding_id: string; title: string; summary: string; impact: string; fix: string; limitations: string; cwe: string;
  cwe_name: string; cwe_url?: string | null; owasp: string; evidence_status: string; secret_notice?: string | null;
}
export interface Proposal {
  kind: "template" | "ai" | "manual" | "none"; finding_id: string; available: boolean; proposal_id?: string; file?: string;
  template?: string; diff?: string; notes?: string; guidance?: string; limitations?: string; ai_model?: string;
  steps?: string[]; verification?: string[]; context_required?: boolean;
  defensive_test?: { kind: string; name: string; description: Record<string, string> } | null;
}
export interface AssistantAnswer {
  mode: "ai" | "rule_based" | "validation"; unknown_findings?: string[];
  facts?: string[]; risks?: string[]; uncertainties?: string[]; sources?: string[]; provider_id?: string;
  ai_status?: "temporarily_unavailable" | "not_used"; fallback_kind?: string; question_redacted?: boolean;
  grounding?: { findings: string[]; sources: string[] }; unknown_notice?: string | null; suggested_findings?: string[]; provider?: string; model?: string; fallback_reason?: string | null; answer: string;
  referenced_findings: string[]; confidence: string; limitations: string; snippets_shared: string[];
}
export interface ArchNode { id: string; label: string; path: string; kind: string; evidence: string; evidence_ar?: string; findings: string[]; max_severity: Severity | null; }
export interface ArchEdge { id: string; source: string; target: string; type: string; confirmed: boolean; evidence: string; evidence_ar?: string; }
export interface PublicConfig {
  uploads_enabled: boolean; ai_available: boolean; ai_provider?: string | null; ai_model?: string | null;
  limits: { max_upload_mb: number; max_files: number; scan_timeout_s: number }; retention_minutes: number; ruleset_version: string;
  supported_rules: { id: string; title: { en: string; ar: string } }[];
  assistant?: { mode: "ai" | "rule_based"; provider?: string | null; provider_id?: string; model?: string | null; reason?: string;
    free_tier?: boolean; demo_only?: boolean; consent_required?: boolean; limits?: { per_session: number; per_minute: number; per_day: number } };
  demo_projects?: number;
}
export const SEV_ORDER: Severity[] = ["critical", "high", "medium", "low", "info"];
