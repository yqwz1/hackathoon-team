# One-page MVP brief

**Product:** MANA'A (مناعة) — AI-powered code security platform. **Tagline:** Build with AI. Launch with Confidence.

**Problem:** AI-assisted builders ship insecure JavaScript/TypeScript apps because security findings are hard to see, understand and fix safely.

**Users:** students, indie founders, startup developers and non-specialist builders using AI coding tools (React, Next.js, Node.js, Supabase).

**MVP (built and tested):**
1. **Real scanning** — Semgrep CE + 14-rule MANA'A ruleset, an SQL access-control check, Gitleaks/detect-secrets, OSV dependency lookups; unified, de-duplicated findings with file, line, CWE, OWASP, evidence level and redacted evidence.
2. **Explainable intelligence** — bilingual knowledge base (CWE/OWASP) and the MANA'A Intelligence assistant (Claude, optional) with schema validation, finding-ID checking, consent-gated snippets and a labelled rule-based fallback.
3. **Safe remediation and verification** — diff review, explicit approval, isolated working copy, rescan, before/after comparison, defensive tests (demo), patch export, Security Passport.

**Measured (eval/run_eval.py):** held-out set (33 positives, written before the rule revision): precision 96.8%, recall 90.9%, F1 93.7%; original benchmark (38 positives) with the original rules: 100% / 81.6% / 89.9%. Template fixes cleared on rescan: 8/8 and 12/12. Synthetic sets by the rule author — not a real-world accuracy claim.

**Out of scope:** other languages, runtime/DAST testing, accounts, repository integrations, automatic pushes to user repos.

**Stack:** React, TypeScript, Vite, Tailwind, React Flow, Recharts · FastAPI, Pydantic · Semgrep CE, Gitleaks, detect-secrets, OSV API · Anthropic Claude SDK · Docker, GitHub Actions.
