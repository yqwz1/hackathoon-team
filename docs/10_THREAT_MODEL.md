# Threat model (STRIDE)

**Assets:** uploaded source code; secrets inside it; scan results and reports; server API keys; server integrity and availability.
**Trust boundaries:** browser ↔ API; API ↔ scanner subprocesses; API ↔ OSV / Anthropic; per-session data separation.
**Adversaries:** anonymous internet users; a malicious upload (crafted archive or prompt-injection content); another user trying to read someone else's results.

| # | Threat (STRIDE) | Control implemented | Test |
|---|---|---|---|
| T1 | Path traversal / absolute paths in ZIP (T) | Entry name validation, resolved-path containment | `test_archive.py::test_path_traversal_rejected` (5 variants) |
| T2 | Symlinks / special files (T, I) | Rejected by mode bits; copies skip symlinks | `test_symlink_rejected` |
| T3 | Archive bomb (D) | Upload size, declared total, per-file size, ratio, entry count, *streamed* byte counting | `test_archive_bomb_*`, `test_lying_header_size…`, `test_too_many_entries` |
| T4 | Executing uploaded code (E) | No installs/builds; scanners parse only; defensive tests only for internal demo source | `test_upload_flow_when_enabled` asserts no defensive test for uploads |
| T5 | Shell injection via filenames (E) | Argument lists, `shell=False`, fixed binaries | code review; `run_tool` asserts list args |
| T6 | Scanner suppression via planted `.semgrepignore`/`.gitleaksignore` (T) | Dropped at extraction; MANA'A writes its own `.semgrepignore` | `test_valid_extraction_filters_and_skips` |
| T7 | Credential leakage to scanners (I) | Minimal subprocess env | `test_scanner_env_has_no_credentials` |
| T8 | Secret exposure in UI/API/patch/report (I) | Redaction at source, diff redaction, raw gitleaks report deleted | `test_redaction.py`, `test_full_remediation…` (patch), `test_gitleaks_report_parsing_with_stub` |
| T9 | Secrets / code sent to AI (I) | Metadata only by default; snippets with consent; secret findings never sent | `test_context_excludes_secrets_and_snippets_need_consent` |
| T10 | Prompt injection in repository content (T) | Untrusted-data wrapping, schema output, ID validation, AI fix constraints | `test_nonexistent_finding_rejected`, `test_ai_proposal_rejections` |
| T11 | Cross-session access (I) | Random session tokens (hashed), uniform 404 | `test_session_isolation` |
| T12 | Resource exhaustion (D) | Rate limits (API, scans, AI), scan timeout, CPU rlimit, scans-per-session cap, body size | `test_rate_limit`, `test_scanner_timeout` |
| T13 | XSS from findings/AI text (T) | React escaping; assistant markdown rendered as text nodes, never HTML; strict CSP | code review; CSP header test |
| T14 | SSRF (I) | Only fixed endpoints (OSV, Anthropic); no user URLs fetched | code review (`deps_scanner` asserts URLs) |
| T15 | Modifying user's original files (T) | Changes only in `working/`; originals hashed in tests | `test_full_remediation_and_verification` |
| T16 | Stale/forged fix application (T) | Proposals bound to file SHA-256; explicit `approved: true` | `test_apply_requires_approval_and_rejects_stale` |
| T17 | Data retention (I) | ZIP deleted after extraction; janitor purges after retention; DELETE endpoint; startup wipe | `test_upload_flow_when_enabled` (delete) |
| T18 | Info leakage via errors (I) | Generic 500 handler; no docs/OpenAPI endpoints; no server header | code review; CI container job checks `/docs` is not served |
| T19 | Rate-limit bypass via spoofed `X-Forwarded-For` (D) | Forwarded headers trusted only from `FORWARDED_ALLOW_IPS` (default 127.0.0.1) | config review |
| T20 | Oversized chunked body bypassing the size check (D) | POST/PUT/PATCH without `Content-Length` refused (411) | `test_chunked_post_without_length_refused` |
| T21 | Scanner memory exhaustion (D) | Container memory limit (`docker run --memory`, platform plan); optional `RLIMIT_AS` via `MANAA_SCANNER_MEMORY_MB` is off by default because it broke Semgrep rescans in CI | CI failure observed and fixed (Dec 2026) |
| T22 | Vulnerable dependencies of MANA'A itself (all) | `npm audit` (0 after React Router 7.18.7 upgrade); `pip-audit` reviewed — see residual risks | audit output in `11_TEST_REPORT.md` |

## Residual risks (documented honestly)
- Scanner processes are not network-isolated (no namespace sandbox in this deployment model); they are configured not to use the network (local rules, metrics off), but a compromised scanner binary could. Mitigation: run the container without outbound network except OSV/Anthropic, or add a seccomp/network-namespace sandbox.
- Rate limiting is per-process and per-IP; behind a proxy it relies on forwarded headers.
- Session tokens live in `sessionStorage`; an XSS would expose them (mitigated by CSP and no HTML rendering).
- Semgrep/Gitleaks parsers process attacker-supplied files; their own vulnerabilities are out of our control (pinned versions, resource limits).
- **Pinned Semgrep dependencies with known advisories** (pip-audit, Dec 2026): `mcp 1.29.0` (5 CVEs; fixed in 1.30.0) and `wcmatch 8.5.2` (CVE-2026-132276, ReDoS on untrusted names against multi-star patterns; fixed in 11.2). Semgrep 1.188.0 (latest) pins `mcp==1.29.0` and `wcmatch~=8.3`, so they cannot be upgraded without breaking Semgrep. MANA'A never runs Semgrep's MCP server, writes its own `.semgrepignore` without multi-star patterns, drops uploaded ignore files, and bounds scanner CPU time — accepted risk until Semgrep updates its pins.
- Uploads should stay disabled on public deployments unless the operator accepts these residual risks.
