# Test report

Executed on 2026-12-05 in the build environment (Linux, Python 3.13.18, Node 22.23.5, Semgrep 1.188.0, detect-secrets 1.5.0, Chromium 158 via Playwright). Every result below is from an actual run; nothing is marked passed without being executed.

| Suite | Command | Result |
|---|---|---|
| Semgrep rule-development tests | `semgrep --test --metrics=off --config backend/rules backend/rules/tests` | **11/11 rule test files passed** |
| Backend unit + integration + security tests | `cd backend && python -m pytest -q` | **64 passed** |
| Front-end type check + production build | `cd frontend && npm run build` (`tsc -b && vite build`) | **passed**, no type errors |
| End-to-end journey (Playwright, Chromium) | `python e2e/test_e2e.py http://127.0.0.1:8000` | **36/36 checks passed**, 0 console errors |
| Evaluation benchmark | `python eval/run_eval.py` | see `12_BENCHMARK_RESULTS.md` |

## What the backend tests cover (64)
| Area | File | Tests |
|---|---|---|
| Archive handling security (traversal ×5, symlink, bombs, lying headers, entry count, duplicates, invalid/oversized/empty) | `test_archive.py` | 15 |
| Secret redaction (UI/API/report never contain demo secrets) | `test_redaction.py` | 4 |
| Scanner integration (rule tests, demo detections, corrected fixture, secrets, unavailable/timeout engines, credential-free env, lockfiles v1/v3/yarn, OSV mock + unreachable, Gitleaks stub + fallback) | `test_scanners.py` | 17 |
| API integration, session isolation, invalid input, uploads (disabled default; enabled flow), rate limit, report, SPA | `test_api.py` | 11 |
| AI: no key, Arabic fallback, valid answer, nonexistent-finding rejection, schema violation, provider failure, consent + secret exclusion, AI-fix consent/key | `test_ai.py` | 9 |
| Remediation and verification (full demo flow, originals untouched, stale/unapproved, partial-fix honesty, validated AI proposal, AI proposal rejections) | `test_remediation.py` | 6 |
| Architecture map evidence | `test_architecture.py` | 2 |

## E2E checks (36)
Landing CTAs and live rule list; uploads-disabled message; real demo scan through progress; dashboard engine status incl. honest OSV row; findings table + search; finding detail (CWE-89, technical mode); architecture map selection; assistant rule-based labelling; remediation proposal → apply → "verified by test"; passport disclaimer + PDF export; methodology and privacy; Arabic switch sets `dir=rtl`; Arabic dashboard, findings, remediation, landing; no horizontal overflow on 6 pages × 2 languages (desktop) and 8 pages (mobile 390 px); mobile menu; skip link is first focusable element; zero console errors. Screenshots: `deliverables/screenshots/` (21 images, desktop 1440 px and mobile 390 px, EN and AR).

## Not executed (and why)
- **Docker image build/run** — no Docker daemon in the build environment. Defined in `Dockerfile`; CI job `docker` builds and smoke-tests it.
- **Live OSV queries** — `api.osv.dev` is not reachable from the build sandbox. Parsing is tested with a mock; the app reports the engine as "unavailable / not assessed" when unreachable (visible in screenshots).
- **Live Gitleaks** — the binary could not be downloaded in the build sandbox. Report parsing, redaction and failure fallback are tested with a stub binary; the Docker image installs Gitleaks 8.21.2 with checksum verification.
- **Live Anthropic API** — no API key available. All AI paths are tested with provider stubs; live behaviour must be checked once a key is configured.
- **GitHub Actions run** — workflow written, not yet run (push pending).
