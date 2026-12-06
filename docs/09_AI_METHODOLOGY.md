# Model and engine methodology

## Why a hybrid approach
Detection must be reproducible and auditable, so it is done by deterministic engines whose output can be traced to a rule and a line. Language models are good at explanation, prioritisation and drafting code changes, but can hallucinate; they are therefore used only on top of deterministic evidence, behind validation.

## Deterministic components
- **Semgrep CE 1.188.0** with the MANA'A ruleset `backend/rules` (version 2026.12.1): 12 JS/TS rules and 2 SQL rules, each with rule-development tests (`backend/rules/tests`, `backend/tests/sql_rule_fixtures`).
- **MANA'A SQL access-control check** (`scanners/sql_rls.py`): tables created without Row Level Security ever being enabled — an "absence" check Semgrep cannot express.
- **Gitleaks** (Docker image) or **detect-secrets** (fallback) for credentials; values redacted and never transmitted.
- **OSV.dev API** for advisories on exact lockfile versions.
- **Normaliser**: de-duplication; agreement between two engines marks a finding **corroborated** — never "confirmed" or "verified".

## Evidence and remediation scales
| Evidence (does the weakness exist?) | Meaning |
|---|---|
| Scanner-reported | one engine, high-confidence rule |
| Corroborated | two independent engines flag the same location; stronger, still unverified |
| Potential weakness | medium-confidence pattern; needs review |
| Manual review required | low-confidence or intent-dependent (e.g. deliberately public table) |
| Independently verified | a reviewed functional test *failed on the original* demo code, demonstrating the weakness (controlled demo only) |
| Not assessed | could not be checked |

| Remediation | Meaning |
|---|---|
| Fix suggested | reviewed template available |
| Fix applied | applied to the isolated working copy |
| Still detected | rescan: the original rule still reports it |
| No longer detected | rescan: the original rule no longer reports it — static evidence only |
| Functional test passed / failed | a specific defensive test exercised the fixed demo code |
| Manual fix and verification | no template exists |

Every template also records what it does **not** complete (e.g. SHA-256 is not a password hash; an exposed JWT key must be rotated; RLS needs policies), shown after applying and in the Security Passport.
- **Fix templates**: Semgrep `fix` output and one Python template (RLS); applied by byte offset.
- **Verification**: rescans and, for the controlled demo, Node.js defensive tests.

## How pretrained AI is used
- **Provider and model (public deployment):** Google Gemini through the official REST API (`generateContent` with a JSON
  `responseSchema`), model `gemini-3.1-flash-lite` — listed as a stable model and "Free of charge" on the Gemini API free
  tier on Google's pricing page (checked 6 Dec 2026). Configured by `AI_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL`.
  Anthropic Claude remains an optional alternative (`AI_PROVIDER=anthropic`). MANA'A never switches provider or model on
  its own; if the configured one fails, the rule-based assistant answers instead.
- **Uses:** questions in Arabic or English about the current scan; finding-specific explanations; prioritisation; business
  impact in plain language or technical detail; explanation of RLS policies and permissions; interpretation of verification
  results; follow-up questions (the last three turns of the same scan are included); optional fix drafts for findings
  without a reviewed template.
- **Grounding (retrieval before every request):** the endpoint deterministically selects the findings the question is about
  (explicit IDs → IDs from the previous turn → topic keywords → highest-severity findings) and attaches, for each, MANA'A's
  evidence-specific explanation (detected / why / impact / remediation / verification / limitations), evidence status,
  static re-check and functional-test result, any human review decision (labelled as human), and the allowed source
  identifiers (`MANAA-KB:<category>`, `CWE-…`, `OWASP-…`, advisory IDs present in the scan). This is retrieval from MANA'A's
  own curated knowledge base and scan data — there is no web search, vector database or external retrieval.
- **Output contract:** `answer`, `facts` (what the evidence shows), `risks` (conditional impacts), `uncertainties`,
  `referenced_findings`, `sources`, `confidence`, `limitations`. The response is rejected — and the labelled rule-based
  answer shown — if it references a finding ID that does not exist, cites a source that was not provided, mentions a
  CVE/GHSA not present in the scan, or breaks the schema.
- **What the model may not do:** add findings, change severities, evidence or human review decisions, or claim a
  vulnerability is confirmed, exploitable or fixed beyond what the evidence status and verification results say. It
  explains; the scanners detect and the defensive tests verify.
- **Injection resistance:** project data and the user's question are wrapped as untrusted data (`<untrusted_project_data>`,
  `<user_question>`); the system instruction forbids following instructions inside them and revealing configuration.
- **Privacy (free tier):** Google may use free-tier content to improve its products, so: explicit consent per browser
  session; generative AI only for the two bundled synthetic demo projects (uploads never reach it); questions limited to
  600 characters and stripped of e-mail addresses, phone/ID numbers, credentials and tokens; secret values and the lines
  that contain them, session tokens and the API key are never sent; code snippets only with a second per-question consent.
- **Usage protection:** per session (25), per minute server-wide (8), per day server-wide (200), 2 concurrent requests,
  ≤1,200 output tokens, 25 s timeout. Quota exhaustion (HTTP 429), timeouts, unavailable model (404), auth errors and
  blocked/truncated output all fall back to the rule-based assistant, shown as "AI temporarily unavailable".

## Knowledge sources
MITRE CWE, OWASP Top 10 (2021), OSV.dev. The knowledge base (`backend/app/knowledge.py`) is hand-written in English and Arabic.

## Why no custom model training
The task is explanation and remediation of findings produced by deterministic engines. Pretrained models already handle code and both languages; training would need labelled data we do not have, add cost, and weaken auditability. Constraining a general model with evidence and validation is the more defensible MVP design.

## Known limitations
- **Static analysis:** intra-file pattern matching only; no cross-file data flow, aliasing or wrapper tracking; cannot know whether input is attacker-controlled; validation logic is not recognised (one held-out false positive). On the held-out set the revised rules miss 3 of 33 cases (see `12_BENCHMARK_RESULTS.md`). Absence of findings ≠ absence of vulnerabilities.
- **Secrets:** cannot tell real credentials from placeholders; one labelled secret missed in the benchmark.
- **Dependencies:** requires network access to OSV and exact lockfile versions; reachability not analysed; pnpm not supported.
- **LLMs:** can be wrong or incomplete even when references and sources are valid; output should be reviewed. Mocked
  tests (`backend/tests/test_gemini_mocked.py`) cover the request format, error mapping, privacy gating, validation and
  limits; live tests (`backend/tests/live/test_live_gemini.py`) run real Gemini requests in CI when the `GEMINI_API_KEY`
  repository secret exists, and their recorded outputs are reported separately (`docs/19_GEMINI_INTEGRATION_REPORT.md`).

## Why AI is useful beyond conventional scanning
Scanners answer *what matched where*. Builders also need *what does this mean for my app, what first, and how do I fix this specific code* — in their language. The LLM layer answers follow-up questions grounded in the actual finding list, adapts depth (plain vs technical), works in Arabic and English, and drafts fixes for findings that have no reviewed template. Deterministic engines stay the source of truth; the AI never adds findings.
