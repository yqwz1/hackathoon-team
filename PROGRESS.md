# MANA'A — build progress log

## Round 1 (initial build)
- [x] Scanner pipeline, demo fixtures, API, remediation, AI assistant w/ fallback, 12 bilingual screens
- [x] Original benchmark (frozen in `eval/results/original-2026.12.0/`)
- [x] Docs, deck, video

## Round 2 (final audit) — 5 Dec 2026
- [x] GitHub access fixed (repository added to the session); branch `feature/manaa-mvp` pushed, no force-push
- [x] GitHub Actions: backend, frontend, live-integrations, E2E, Docker — all green
- [x] Live Gitleaks 8.21.2 + live OSV verified in CI; Docker image built and journey-tested in CI
- [ ] Live Claude — tests ready; owner must add `ANTHROPIC_API_KEY` repository secret
- [x] Status vocabulary corrected (corroborated ≠ verified; functional test passed ≠ no longer detected; follow-ups)
- [x] Held-out set committed before rule changes; rules 2026.12.1; 2×2 evaluation matrix
- [x] Security hardening: proxy allowlist, chunked-body refusal, npm audit clean, pip-audit residuals documented
- [x] UI: plain-language summary, status legend, Arabic backend messages, overflow fixes; E2E 41/41
- [x] Deck (16 slides) and video (30 s) refreshed with verified content
- [ ] Public deployment — `render.yaml` ready; owner must connect a hosting account
- [ ] Team names on slide 16
