# NAMKKEN AI Hackathon 2026 — MANA'A submission checklist

Status as of 6 Dec 2026 (UAT refinement round, commit 865b60d). ✅ done and verified · ⚠️ done with a stated limitation · ❌ outstanding (owner action)

| Item | Status | Location / evidence |
|---|---|---|
| Complete source code on GitHub | ✅ | `github.com/yqwz1/hackathoon-team`, branch `feature/manaa-mvp` |
| Recoverable Git bundle | ✅ | `manaa-mvp.bundle` (verified with `git bundle verify` and a test clone) |
| CI on GitHub Actions (backend, frontend, live integrations, E2E, Docker, ARM64 publish, production verify) | ✅ | Actions tab |
| Docker build + production-container E2E | ✅ | CI `docker` job (56/56 journey + 33/33 UAT checks against the container; ARM64 image passes both at 512 MB / 0.25 vCPU, peak 264 MiB) |
| Live Gitleaks integration | ✅ | CI `live-integrations`; `eval/results/live-integrations-ci.json` |
| Live OSV integration | ✅ | same; real advisory IDs for the demo lockfiles |
| Live Anthropic Claude integration | ❌ | tests ready, skipped until the owner adds `ANTHROPIC_API_KEY` (SnapDeploy env var + GitHub Actions secret); cost limits built in — see `docs/13_DEPLOYMENT_GUIDE.md` |
| Public deployment + verified URL | ✅ | https://manaa-d9d9e.containers.snapdeploy.app — SnapDeploy free tier, no card; 26/26 production checks (`Verify production` workflow) + manual browser walkthrough (scan, fix & verify, passport, Arabic RTL). Free tier sleeps after 15 min (60–90 s wake) |
| Editable 16-slide PowerPoint | ⚠️ | `deliverables/deck/MANAA-NAMKKEN-2026.pptx` — live URL + QR (decoded and checked) on slide 16; team names still a marked placeholder |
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
| UAT feedback (16 items) implemented and tested | ✅ | `docs/17_UAT_REPORT.md` (generated from `deliverables/uat-results-ci.json` and `deliverables/uat-backend-results.json`) |
| Human-in-the-loop review | ✅ | finding page → Human review; included in the Security Passport |
| Evaluation evidence in the app | ✅ | Methodology page; `/api/evaluation` (JSON) and `/api/evaluation/summary.md` |
