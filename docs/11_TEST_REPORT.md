# Test report

All results below come from actual executions on 5 Dec 2026, either in the build environment (Linux, Python 3.13.18, Node 22, Semgrep 1.188.0, detect-secrets 1.5.0, Chromium via Playwright) or in GitHub Actions (`yqwz1/hackathoon-team`, branch `feature/manaa-mvp`). Nothing is marked passed without being executed; skipped tests are reported as skipped.

## Update — live generative AI release (7 Dec 2026)
Live and mocked AI results are listed separately; details in `docs/19_GEMINI_INTEGRATION_REPORT.md`.

| Suite | Where | Result |
|---|---|---|
| Backend tests (incl. 23 **mocked** Gemini tests) | local + CI `backend` | **123 passed**, 21 skipped (live tests without `LIVE_TESTS=1`) |
| **Live** Gemini integration (real API, demo data) | CI `live-integrations`, run 47707049123 (commit 7ca99f5) | **12/12 Gemini tests passed**; Gitleaks/OSV live tests passed; 5 Claude tests skipped (not configured) |
| Live Gemini — earlier failure kept on record | CI run 47706693063 (commit 0ff066c) | 1 failed: valid-but-ungrounded citation `CWE-798, OWASP-A07:2021` rejected → fixed in 7ca99f5 |
| Mocked AI UI (EN/AR) | local, `e2e/test_ai_ui.py … mock` | 16/16 (mock) |
| Journey + UAT on the deployed ARM64 image, 512 MB / 0.25 vCPU | CI `publish-arm64` run 47707049116 (commit 7ca99f5) | **56/56** journey, **33/33** UAT, peak 259 MiB, OOMKilled=false |
| Production API checks | CI `Verify production` run 47706693100 | 26/26 API checks pass (health, engines, headers, uploads off, isolation, full demo scan 34 s wall / 15.2 s server) |
| Production browser checks | real Chrome, 7 Dec 2026 | live Gemini answers in English and Arabic; F-999 rejected without an AI call; prompt injection refused; UAT spot checks: auto-navigation to results, landing scope/AI mode, no upload CTA, filters + URL state (8 of 27 for High + "F-01"), F-027 SELECT-only explanation with human decision, F-001 all explanation sections, human review saved/labelled/resettable and shown in the Arabic passport, map table view (18 rows), Arabic RTL methodology with downloadable evaluation |
| Headless browser suites against the public host | CI `Verify production` | informational only: the host's Cloudflare edge blocks datacenter headless Chrome (`/start` never renders); the identical image passes them in CI |

## Summary
| Suite | Where | Command | Result |
|---|---|---|---|
| Semgrep rule-development tests (ruleset 2026.12.1) | local + CI | `semgrep --test --metrics=off --config backend/rules backend/rules/tests` | **all passed** |
| Backend unit / integration / security tests | local + CI | `cd backend && python -m pytest -q` | **68 passed**, 9 skipped (live tests, need `LIVE_TESTS=1`) |
| Live integrations (real Gitleaks, real OSV) | CI `live-integrations` | `LIVE_TESTS=1 python -m pytest tests/live` | **4 passed**, 5 skipped (Claude: no `ANTHROPIC_API_KEY` secret) |
| Front-end type check + build | local + CI | `npm run build` | **passed** |
| Playwright journey (dev server) | local + CI `e2e` | `python e2e/test_e2e.py` | **53/53** (now also asserts no untranslated i18n keys) |
| Playwright journey against the **production Docker container** | CI `docker` | same, against `docker run --memory=2g manaa:ci` | **53/53** |
| ARM64 image under free-tier limits | CI `publish-arm64` (run 47571854688) | same, `docker run --memory=512m --cpus=0.25` | **53/53**, peak 251.7 MiB / 512 MiB, OOMKilled=false |
| **Public deployment** (SnapDeploy free tier) | CI `Verify production` (runs 47570156571, 47570693247) | `python e2e/verify_production.py https://manaa-d9d9e.containers.snapdeploy.app` | **26/26** — health, Semgrep 1.188.0, Gitleaks 8.21.2 + detect-secrets 1.5.0, OSV live (10 advisories), uploads refused (403), CSP/nosniff/DENY/no-referrer, no server banner, session isolation, report, architecture, assistant fallback; demo scan 21.5 s wall on 0.25 vCPU |
| Public deployment, real browser | manual, Chrome, 6 Dec 2026 | landing EN/AR, demo scan (27 findings, 16.9 s), dashboard, Fix & verify (F-024 applied → rescanned 17→16 → functional test passed), Security Passport, Arabic RTL dashboard | pass; found and fixed an untranslated secrets-engine label |
| Browser E2E against the public host | CI `Verify production` | headless Chromium | desktop portion passed; mobile portion stalls because the host's Cloudflare edge throttles headless Chrome from datacenter IPs — informational only |
| Container credential exposure (canary key) | CI `docker` | canary `ANTHROPIC_API_KEY` not returned by `/`, `/docs`, `/api/config`, `/api/health`; no Swagger/OpenAPI served | **passed** |
| Upload flow in a real browser (uploads explicitly enabled) | local | Playwright, port 8001 | **passed**, 0 console errors |
| Dependency audit | local | `npm audit --omit=dev`; `pip-audit -r requirements.txt` | npm **0 vulnerabilities** (after React Router 7.18.7); pip: 6 advisories in Semgrep-pinned `mcp`/`wcmatch` — accepted residual risk (`10_THREAT_MODEL.md`) |
| Benchmarks | local + CI | `python eval/run_eval.py …` | see `12_BENCHMARK_RESULTS.md` |

## Live integration results (CI, raw data in `eval/results/live-integrations-ci.json`)
**Gitleaks 8.21.2** (installed from the official release, checksum verified):
- Demo (vulnerable): with both engines combined, `.env:2`, `.env:3` and `src/server/config.js:4` were found; `config.js:4` was flagged by both engines → *corroborated*. All evidence redacted (e.g. `SESSION_SECRET=b8e************`); no demo secret value appeared in any evidence string (asserted).
- Demo (corrected): 0 findings. Placeholder-only negative file: 0 findings.
- Secret fixtures (5 labelled lines): Gitleaks alone found 3/5 (0 FP); detect-secrets alone 4/5; **combined 5/5, 0 FP**. These fixtures motivated running both engines, so this is development evidence, not an independent benchmark.
- Failure handling: a crashing Gitleaks binary (exit 3) → `detect-secrets` fallback used and the reason shown.

**OSV API** (`api.osv.dev`, real network):
- Demo (vulnerable) lockfile: completed in ~1–1.5 s, coverage *complete*; 10 advisories, including lodash 4.17.15 → GHSA-35jh-r3h4-6jhm, GHSA-p6mc-m468-83gw, GHSA-r5fr-rjxr-66jc, GHSA-xxjr-mmjv-4gpg, GHSA-29mw-wpgm-hmr9; jsonwebtoken 8.5.1 → GHSA-8cf7-32gw-wr33, GHSA-hjrf-2m68-5959, GHSA-qwph-4952-7xr6; express 4.17.1 → GHSA-qw6h-vgh9-j6wx, GHSA-rv95-896h-c2vc.
- Demo (corrected): the live service showed our "fixed" lodash 4.17.21 still had GHSA-r5fr-rjxr-66jc and GHSA-xxjr-mmjv-4gpg; after moving to 4.18.0 it still reported GHSA-f23m-r3pf-42rh. With 4.18.1 the live service reports **0 advisories** for the corrected fixture (CI run 47559740819, 5 Dec 2026). Advisory data changes over time; rerun to refresh.
- Unavailable service: a real request that cannot complete (0.001 s timeout) → status *unavailable*, coverage *unavailable*, 0 findings, message "Dependency risk was NOT assessed".

**Anthropic Claude**: 5 live tests (model availability, grounded EN answer, grounded AR answer, prompt-injection resistance, secret exclusion with request capture) are implemented and **skipped** because no API key is configured. They will run automatically once the repository secret is added. AI behaviour is otherwise verified only with provider stubs (schema validation, nonexistent-ID rejection, consent gating, secret exclusion, fallback).

## Defects found and fixed during this audit
- Security Passport and dashboard showed the raw key `eng.gitleaks+detect-secrets` (found in production) → translations added; E2E now fails on any raw i18n key.
- CI E2E mobile overflow on the dashboard (transient chart width) → grid children `min-w-0`, chart clipped, long tokens wrap.
- `RLIMIT_AS` hardening broke Semgrep rescans on CI → made opt-in; container memory limit used instead.
- Eval runner applied the innerHTML template to `insertAdjacentHTML` findings → runner now mirrors the app's template applicability.
- Untranslated backend messages in the Arabic UI → Arabic renderings for all fixed backend messages.
- CI credential check flawed (SPA serves 200 for `/docs`) → replaced by canary-key and Swagger/OpenAPI checks.
- Corrected demo fixture used vulnerable lodash versions → updated per live OSV results.

## UAT refinement round (6 Dec 2026, commit 865b60d)

| Suite | Where | Result |
|---|---|---|
| Backend tests incl. 30 UAT acceptance tests (`backend/tests/test_uat.py`) | local + CI `backend` job (run 47693810723) | **100 passed**, 9 live tests skipped (no API key / sandbox network) |
| Browser journey (`e2e/test_e2e.py`, now 56 checks) | CI `docker` job and evidence run 47693826578 on the production image (live Gitleaks + OSV) | **56/56** |
| Browser UAT suite (`e2e/test_uat.py`, 33 checks: slow/interrupted network, refresh, failure, duplicate clicks, EN/AR, RTL, mobile, review workflow, URL state, config states) | same production image | **33/33** (`deliverables/uat-results-ci.json`) |
| ARM64 image at SnapDeploy limits (512 MB, 0.25 vCPU) | CI `publish-arm64` run 47693810680 | journey **56/56**, peak 249.5 MiB; UAT **33/33**, peak 264.3 MiB; OOMKilled=false; image `arm64-865b60d` |
| Benchmark re-run after the RLS-policy severity change | local | unchanged: held-out 30/1/3, original (revised rules) 35/2/3, secrets 4/0/1, fixes 8/8 |

Defect found by the UAT suite and fixed: under the UAT load several scans overlapped in the 512 MB container and the kernel's
out-of-memory killer fired, although every functional check passed. Fix: `MAX_CONCURRENT_SCANS` (1 in the ARM64 image) —
extra scans wait as “queued”. Re-test: no OOM kill (above). Per-item details: `docs/17_UAT_REPORT.md`.
