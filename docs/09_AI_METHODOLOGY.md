# Model and engine methodology

## Why a hybrid approach
Detection must be reproducible and auditable, so it is done by deterministic engines whose output can be traced to a rule and a line. Language models are good at explanation, prioritisation and drafting code changes, but can hallucinate; they are therefore used only on top of deterministic evidence, behind validation.

## Deterministic components
- **Semgrep CE 1.188.0** with the MANA'A ruleset `backend/rules` (version in `backend/rules/VERSION`): 12 JS/TS rules and 2 SQL rules. Each has rule-development tests (`backend/rules/tests`, `backend/tests/sql_rule_fixtures`).
- **Gitleaks** (Docker image) or **detect-secrets** (fallback) for credentials; values redacted and never transmitted.
- **OSV.dev API** for advisories on exact lockfile versions.
- **Normaliser**: de-duplication; cross-engine corroboration marks a finding "confirmed".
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
- **Static analysis:** intra-file pattern matching only; no cross-file data flow; cannot know whether input is attacker-controlled; misses variants (7 documented false negatives in the benchmark); absence of findings ≠ absence of vulnerabilities.
- **Secrets:** cannot tell real credentials from placeholders; one labelled secret missed in the benchmark.
- **Dependencies:** requires network access to OSV and exact lockfile versions; reachability not analysed; pnpm not supported.
- **LLMs:** can be wrong or incomplete even when references are valid; output should be reviewed. Live AI was **not** exercised in this build environment (no API key); AI paths are tested with provider stubs.
