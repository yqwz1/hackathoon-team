# NAMKKEN AI Hackathon 2026 — MANA'A submission checklist

Status as of 5 Dec 2026. ✅ done and verified · ⚠️ done with a stated limitation · ❌ outstanding (owner action)

| Item | Status | Location / evidence |
|---|---|---|
| Complete source code on GitHub | ✅ | `github.com/yqwz1/hackathoon-team`, branch `feature/manaa-mvp` |
| Recoverable Git bundle | ✅ | `manaa-mvp.bundle` (verified with `git bundle verify` and a test clone) |
| CI on GitHub Actions (backend, frontend, live integrations, E2E, Docker) | ✅ | Actions tab — all 5 jobs green |
| Docker build + production-container E2E | ✅ | CI `docker` job (41/41 checks against the container) |
| Live Gitleaks integration | ✅ | CI `live-integrations`; `eval/results/live-integrations-ci.json` |
| Live OSV integration | ✅ | same; real advisory IDs for the demo lockfiles |
| Live Anthropic Claude integration | ❌ | tests ready, skipped until the owner adds `ANTHROPIC_API_KEY` (Render env var + GitHub Actions secret); cost limits built in — see `docs/13_DEPLOYMENT_GUIDE.md` |
| Public deployment + verified URL | ❌ | Render free-plan deploy attempted via connected integration → 402 (card required on account). Owner adds card at dashboard.render.com/billing; deployment, live verification, URL + QR in deck follow |
| Editable 16-slide PowerPoint | ⚠️ | `deliverables/deck/MANAA-NAMKKEN-2026.pptx` — team names and live URL are marked placeholders |
| 30-second MP4 | ✅ | `deliverables/video/manaa-30s.mp4` (30.0 s, 1280×720, real app footage) |
| Application screenshots (desktop/mobile, EN/AR) | ✅ | `deliverables/screenshots/` (22 images) |
| Security Passport example | ✅ | `deliverables/sample-security-passport.pdf` |
| PRD (7 NAMKKEN sections) | ✅ | `docs/04_PRD.md` |
| Brand guidelines (8-part draft) | ⚠️ | `docs/07_BRAND_GUIDELINES.md` — proposed structure until the organiser's template is available |
| Technical documentation | ✅ | `docs/08_TECHNICAL_ARCHITECTURE.md`, `09_AI_METHODOLOGY.md`, `10_THREAT_MODEL.md` |
| Test results | ✅ | `docs/11_TEST_REPORT.md` |
| Benchmark results (original + held-out) | ✅ | `docs/12_BENCHMARK_RESULTS.md`, `eval/results/` |
| Deployment documentation | ✅ | `docs/13_DEPLOYMENT_GUIDE.md` |
| Demo script, presentation content, video storyboard | ✅ | `docs/14–16` |
| Team names | ❌ | supply names; replace placeholders on slide 16 |
| Default branch | ✅ | `feature/manaa-mvp` is the repository default branch (verified via GitHub API) and the deployment branch |
