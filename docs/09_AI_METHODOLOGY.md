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
- Model: Anthropic Claude via the official SDK; default `claude-sonnet-5-5` (current per the official models overview, Dec 2026), configurable with `ANTHROPIC_MODEL`.
- Uses: answering questions about the current scan, prioritisation, explanations, optional fix proposals for findings without a template.
- Inputs: finding metadata by default; sanitised snippets (±3 lines, secret lines withheld, long tokens masked) only with per-request consent; repository content wrapped in `<untrusted_project_data>` with instructions never to follow it.
- Output: forced through a tool-use JSON schema, validated with Pydantic; any finding ID not in the scan → response rejected and the rule-based answer is shown with the reason. AI fix proposals must stay inside the reviewed line window, are size-limited, and are rejected if they introduce `eval`, `child_process`, `exec(`, `new Function`, URLs or `process.exit` not present before.
- Without a key or on provider failure: rule-based answers from the knowledge base, labelled "not generative AI".

## Knowledge sources
MITRE CWE, OWASP Top 10 (2021), OSV.dev. The knowledge base (`backend/app/knowledge.py`) is hand-written in English and Arabic.

## Why no custom model training
The task is explanation and remediation of findings produced by deterministic engines. Pretrained models already handle code and both languages; training would need labelled data we do not have, add cost, and weaken auditability. Constraining a general model with evidence and validation is the more defensible MVP design.

## Known limitations
- **Static analysis:** intra-file pattern matching only; no cross-file data flow, aliasing or wrapper tracking; cannot know whether input is attacker-controlled; validation logic is not recognised (one held-out false positive). On the held-out set the revised rules miss 3 of 33 cases (see `12_BENCHMARK_RESULTS.md`). Absence of findings ≠ absence of vulnerabilities.
- **Secrets:** cannot tell real credentials from placeholders; one labelled secret missed in the benchmark.
- **Dependencies:** requires network access to OSV and exact lockfile versions; reachability not analysed; pnpm not supported.
- **LLMs:** can be wrong or incomplete even when references are valid; output should be reviewed. Live Claude tests exist (`backend/tests/live`) and run in CI only when the owner adds the `ANTHROPIC_API_KEY` repository secret; until then AI paths are verified with provider stubs only.

## Why AI is useful beyond conventional scanning
Scanners answer *what matched where*. Builders also need *what does this mean for my app, what first, and how do I fix this specific code* — in their language. The LLM layer answers follow-up questions grounded in the actual finding list, adapts depth (plain vs technical), works in Arabic and English, and drafts fixes for findings that have no reviewed template. Deterministic engines stay the source of truth; the AI never adds findings.
