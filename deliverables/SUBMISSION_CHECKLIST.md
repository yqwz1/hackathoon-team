# NAMKKEN AI Hackathon 2026 — MANA'A submission checklist

Status as of 7 Dec 2026 (final AI × Cybersecurity redesign, production image built from commit c942b5e). ✅ done and verified · ⚠️ done with a stated limitation · ❌ outstanding (owner action)

| Item | Status | Location / evidence |
|---|---|---|
| Complete source code on GitHub | ✅ | `github.com/yqwz1/hackathoon-team`, branch `feature/manaa-mvp` |
| Recoverable Git bundle | ✅ | `manaa-mvp.bundle` (verified with `git bundle verify` and a test clone) |
| CI on GitHub Actions (backend, frontend, live integrations, E2E, Docker, ARM64 publish, production verify) | ✅ | Actions tab |
| Docker build + production-container E2E | ✅ | CI `docker` job (56/56 journey + 33/33 UAT checks against the container; ARM64 image passes both at 512 MB / 0.25 vCPU, peak 259 MiB, run 47707049116) |
| Live Gitleaks integration | ✅ | CI `live-integrations`; `eval/results/live-integrations-ci.json` |
| Live OSV integration | ✅ | same; real advisory IDs for the demo lockfiles |
| Live generative AI (Google Gemini, free tier) | ✅ | `gemini-3.1-flash-lite`, billing not enabled; 12/12 live CI tests; verified in English and Arabic on the public site — `docs/19_GEMINI_INTEGRATION_REPORT.md` |
| Anthropic Claude (optional provider) | ⚠️ | supported, not configured; its 5 live tests are skipped |
| Public deployment + verified URL | ✅ | https://manaa-d9d9e.containers.snapdeploy.app — SnapDeploy free tier, no card; 26/26 production checks (`Verify production` workflow) + manual browser walkthrough (scan, fix & verify, passport, Arabic RTL). Free tier sleeps after 15 min (60–90 s wake) |
| Editable 16-slide PowerPoint | ✅ | `deliverables/deck/MANAA-NAMKKEN-2026.pptx` + PDF: new violet/cyan identity, production screenshots of the redesigned site, team on slide 16, URL + QR (decoded). Slide 12 uses genuine Gemini answers captured before the redesign (disclosed) because Gemini returned 503s during the redesign captures |
| 30-second MP4 | ✅ | `deliverables/video/manaa-30s.mp4` (30.0 s, 1280×720): production footage of the redesigned site, captions in their own band; AI scene is a genuine production Gemini answer captured before the redesign |
| Cinematic launch film (recommended submission) | ✅ | `deliverables/cinematic/MANAA-CINEMATIC-LAUNCH-30S.mp4` (exactly 30.000 s, 1920×1080, 30 fps, H.264 + AAC stereo, British male VO, original score). Also a no-VO version, thumbnail, VO script, storyboard, source and audio licensing in `deliverables/cinematic/`. The earlier 30 s video is kept as a backup. |
| Application screenshots (desktop/mobile, EN/AR) | ✅ | `deliverables/screenshots/` (22 images) |
| Security Passport example | ✅ | `deliverables/sample-security-passport.pdf` |
| PRD (7 NAMKKEN sections) | ✅ | `docs/04_PRD.md` |
| Brand guidelines (8-part draft) | ⚠️ | `docs/07_BRAND_GUIDELINES.md` — proposed structure until the organiser's template is available |
| Technical documentation | ✅ | `docs/08_TECHNICAL_ARCHITECTURE.md`, `09_AI_METHODOLOGY.md`, `10_THREAT_MODEL.md` |
| Test results | ✅ | `docs/11_TEST_REPORT.md` |
| Benchmark results (original + held-out) | ✅ | `docs/12_BENCHMARK_RESULTS.md`, `eval/results/` |
| Deployment documentation | ✅ | `docs/13_DEPLOYMENT_GUIDE.md` (incl. non-destructive update + rollback via `snapdeploy-update.yml`) |
| Demo script, presentation content, video storyboard | ✅ | `docs/14–16` |
| Team names | ✅ | slide 16 "Meet the Team / فريق العمل": Aseel Sami Melebari, Wahib Walaa Mohammed, Ahmed Ashraf Bakhsh |
| Default branch | ✅ | `feature/manaa-mvp` is the repository default branch (verified via GitHub API) and the deployment branch |
| UAT feedback (16 items) implemented and tested | ✅ | `docs/17_UAT_REPORT.md` (generated from `deliverables/uat-results-ci.json` and `deliverables/uat-backend-results.json`) |
| Human-in-the-loop review | ✅ | finding page → Human review; included in the Security Passport |
| Evaluation evidence in the app | ✅ | Methodology page; `/api/evaluation` (JSON) and `/api/evaluation/summary.md` |
| Secrets handling | ✅ | `GEMINI_API_KEY` and `SNAPDEPLOY_TOKEN` only in GitHub Actions Secrets / SnapDeploy env; never in code, image, logs, screenshots or reports |
| Final audit (AI activation) | ✅ | `docs/20_AI_ACTIVATION_AUDIT.md` |
| Visual redesign (all 12 screens) | ✅ | live on production; before/after in `deliverables/before-after/`; guidelines in `docs/07_BRAND_GUIDELINES.md` |
