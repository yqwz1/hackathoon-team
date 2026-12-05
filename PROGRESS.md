# MANA'A — build progress log

Resumable checklist (updated as work completes).

- [x] Repository inspected (empty `main`, no prior work to preserve)
- [x] Semgrep ruleset (14 rules, JS/TS/React/Node/Next + Supabase SQL) with rule-dev tests
- [x] Scanner pipeline: Semgrep, secrets (Gitleaks / detect-secrets fallback), OSV, normalisation, dedupe
- [x] Controlled demo fixtures (vulnerable + corrected) and defensive verification tests
- [x] Backend API: sessions, isolation, rate limits, upload hardening, remediation, rescan, report, AI w/ fallback
- [x] Backend test suite (62 tests)
- [ ] Frontend (12 screens, EN/AR)
- [ ] Evaluation suite + benchmark report
- [ ] E2E (Playwright) + screenshots
- [ ] Docs, Docker, CI, deck, video
