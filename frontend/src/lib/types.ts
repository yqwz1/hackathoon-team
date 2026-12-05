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
}
export interface TestResult { name: string; passed: boolean | null; detail: string; description: Record<string, string> }
export interface Verification {
  baseline_test?: TestResult | null; rescan_ms: number; still_detected: boolean; kind: string; at: string;
  defensive_test?: { name: string; passed: boolean | null; detail: string; description: Record<string, string> } | null;
  new_findings_in_file: { rule_id: string; line: number }[];
}
export interface ScannerStatus { name: string; engine: string; version?: string | null; status: string; detail: string; detail_ar?: string; duration_ms: number; findings: number; }
export interface Coverage {
  files_total: number; files_analyzed: number; files_by_language: Record<string, number>; unsupported_files: number;
  dependency_manifests: string[]; lockfiles: string[]; dependencies_total: number; dependencies_resolved: number;
  dependency_coverage: string; notes: string[]; notes_ar?: string[];
}
export interface ScanSummary {
  id: string; project_name: string; source: string; demo_id?: string | null; status: string; stage: string;
  stages_done: string[]; created_at: string; completed_at?: string | null; error?: string | null; findings_total: number;
}
export interface ScanDetail extends ScanSummary {
  fingerprint?: string; duration_ms?: number; findings?: Finding[]; by_severity?: Record<Severity, number>;
  scanners?: ScannerStatus[]; coverage?: Coverage; ruleset_version?: string;
  remediation?: { applied: number; functional_test_passed: number; not_detected_after_fix: number; failed: number; independently_verified: number; fixable: number };
}
export interface Explanation {
  finding_id: string; title: string; summary: string; impact: string; fix: string; limitations: string; cwe: string;
  cwe_name: string; cwe_url?: string | null; owasp: string; evidence_status: string; secret_notice?: string | null;
}
export interface Proposal {
  kind: "template" | "ai" | "manual" | "none"; finding_id: string; available: boolean; proposal_id?: string; file?: string;
  template?: string; diff?: string; notes?: string; guidance?: string; limitations?: string; ai_model?: string;
  defensive_test?: { kind: string; name: string; description: Record<string, string> } | null;
}
export interface AssistantAnswer {
  mode: "ai" | "rule_based"; provider?: string; model?: string; fallback_reason?: string | null; answer: string;
  referenced_findings: string[]; confidence: string; limitations: string; snippets_shared: string[];
}
export interface ArchNode { id: string; label: string; path: string; kind: string; evidence: string; findings: string[]; max_severity: Severity | null; }
export interface ArchEdge { id: string; source: string; target: string; type: string; confirmed: boolean; evidence: string; }
export interface PublicConfig {
  uploads_enabled: boolean; ai_available: boolean; ai_provider?: string | null; ai_model?: string | null;
  limits: { max_upload_mb: number; max_files: number; scan_timeout_s: number }; retention_minutes: number; ruleset_version: string;
  supported_rules: { id: string; title: { en: string; ar: string } }[];
}
export const SEV_ORDER: Severity[] = ["critical", "high", "medium", "low", "info"];
