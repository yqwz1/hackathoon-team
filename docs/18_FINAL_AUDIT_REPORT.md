# MANA'A — final product refinement and UAT audit report

Date: 6 December 2026 · Branch `feature/manaa-mvp` (repository default) · Commit `8bebfe9`
Public URL: https://manaa-d9d9e.containers.snapdeploy.app (SnapDeploy free tier, no payment details)

## 1. Feedback checklist

| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | Scan progress + automatic navigation | Done, tested | UAT-01a–e |
| 2 | Evidence-accurate explanations (SELECT vs write, roles, intent) | Done, tested | UAT-02, backend `test_uat02_*` |
| 3 | Finding-specific remediation (7 sections, EN/AR) | Done, tested | UAT-03, `test_uat03_*` |
| 4 | Landing page states the real scope | Done, tested | UAT-04, UAT-04b |
| 5 | Assistant mode shown from server config | Done, tested | UAT-05a–c |
| 6 | Invalid finding identifiers | Done, tested | UAT-06a–c, `test_uat06_*` |
| 7 | Arabic localisation audit | Done, tested | UAT-07 (24 screen/language pairs), UAT-14, UAT-18 |
| 8 | File coverage transparency | Done, tested | UAT-08, `test_uat08_*` |
| 9 | Filtered result count | Done, tested | UAT-09a–c |
| 10 | Filters and search in the URL | Done, tested | UAT-10a–c |
| 11 | Upload interface flicker / config states | Done, tested | UAT-11a–b |
| 12 | Functional test states | Done, tested | UAT-12, `test_uat12_*` |
| 13 | Human-in-the-loop review | Done, tested | UAT-13, `test_uat13_*` |
| 14 | Security Passport clarity | Done, tested | UAT-14, `test_uat14_*` |
| 15 | Accessible evaluation evidence | Done, tested | UAT-15, `test_uat15_*` |
| 16 | Architecture table view | Done, tested | UAT-16 |
| + | Preserved features (regressions) | Tested | UAT-17 |

Root causes, solutions, acceptance criteria, expected vs actual values and limitations for every item are in
`docs/17_UAT_REPORT.md`, which is generated from the recorded results (`deliverables/uat-results-ci.json`,
`deliverables/uat-backend-results.json`).

## 2. Most important root causes

- **Stuck progress page.** Reproduced on the live site. Polling stopped correctly and navigation was called, but React Router 7
  keeps the old screen during a navigation transition until the next page's lazily-loaded code has downloaded. On the slow host
  the 415 KB results bundle took long enough to look like a hang. Additionally, one failed or hung request stopped polling permanently.
- **Inaccurate policy explanation.** Explanations were one generic text per category; the RLS policy's actual command and roles
  were never read.
- **Memory (found by the new UAT suite).** Overlapping scans in the 512 MB container triggered the out-of-memory killer even
  though every functional check passed. Fixed with a concurrent-scan limit (`MAX_CONCURRENT_SCANS=1` in the ARM64 image).

## 3. Test results (all executed; nothing assumed)

| Suite | Result | Where |
|---|---|---|
| Backend unit + API + scanner tests (incl. 30 UAT tests) | 100 passed, 9 skipped (live Claude/network tests) | local and CI `backend` |
| Frontend type check + production build | pass | CI `frontend` |
| Browser journey (EN/AR, desktop/mobile) | 56/56 | CI `e2e`, `docker`, ARM64 |
| Browser UAT suite | 33/33 | CI `docker`, evidence run 47693826578, ARM64 |
| Live Gitleaks / OSV integrations | pass | CI `live-integrations` |
| Benchmark re-run (unchanged) | held-out 30 TP / 1 FP / 3 FN; precision 96.8%, recall 90.9%, F1 93.8% | local |

## 4. Benchmark (current, unchanged by this round)

Held-out set (revised rules 2026.12.1): 96.8% precision, 90.9% recall, F1 93.8% (30/33, 1 FP).
Original set, frozen 2026.12.0: 100% / 81.6% / 89.9% (31/38). Small synthetic sets written by the rule author; not real-world accuracy.

## 5. Build, memory and deployment

- Docker (x86) build and container E2E/UAT: pass (CI run 47694763645).
- ARM64 image `ghcr.io/yqwz1/hackathoon-team:latest-arm64` (= `arm64-8bebfe9`, digest `sha256:b5238697876a…`), public, anonymous pull OK.
- At 512 MB / 0.25 vCPU: journey peak **262.3 MiB**, UAT peak **254.8 MiB**, OOMKilled=false (run 47694763701).
- Deployment status: the live container still runs the previous image. **Redeploy pending — see §8.**

## 6. Before and after

| Screen | Before | After |
|---|---|---|
| Landing | `deliverables/screenshots-before/01-landing-desktop-en.png` | `deliverables/screenshots/01-landing-desktop-en.png` |
| Dashboard / coverage | `screenshots-before/04-dashboard-desktop-en.png` | `screenshots-uat/uat08-dashboard-en.png` |
| Finding explanation | `screenshots-before/06-finding-detail-desktop-en.png` | `screenshots-uat/uat02-select-policy-en.png` |
| Human review | — (did not exist) | `screenshots-uat/uat13-review-en.png` |
| Progress under network interruption | — | `screenshots-uat/uat01-progress-interrupted-en.png` |
| Architecture table | — | `screenshots-uat/uat16-architecture-table-en.png` |
| Evaluation evidence | — | `screenshots-uat/uat15-evaluation-en.png` |
| Passport (Arabic) | `screenshots-before/11-passport-desktop-en.png` | `screenshots-uat/uat14-passport-ar.png` |
| Arabic landing | `screenshots-before/17-landing-desktop-ar.png` | `screenshots-uat/uat04-landing-ar.png` |

All "after" images were captured by CI from the production Docker image with live Gitleaks and OSV.

## 7. Remaining bugs and limitations

- Free-tier host sleeps after 15 idle minutes; the first visit waits 60–90 s on SnapDeploy's wake page.
- Scanner rule messages and OSV advisory summaries are shown in their original English (labelled) in Arabic mode.
- With `MAX_CONCURRENT_SCANS=1`, simultaneous visitors queue; a waiting scan shows "Waiting to start".
- Human review decisions are anonymous and session-scoped; they are deleted with the scan after the retention period.
- Headless browsers from datacenter IPs are throttled by the host's Cloudflare edge, so full browser suites run against the identical image in CI; the public URL is verified by API checks and a real browser.
- Generative AI stays inactive until the owner adds an Anthropic API key; no paid service was activated.

## 8. Remaining mandatory human actions

1. **Sign in to snapdeploy.dev in Chrome** so the existing `manaa` container can be redeployed (free; 1 of 5 deploys per 12 h; same URL).
   Then: Containers → `manaa` → Redeploy (it pulls `ghcr.io/yqwz1/hackathoon-team:latest-arm64`), and run
   `python e2e/verify_production.py https://manaa-d9d9e.containers.snapdeploy.app` (or the *Verify production* workflow).
2. Add team member names on slide 16 of `deliverables/deck/MANAA-NAMKKEN-2026.pptx`.
3. Optional: add `ANTHROPIC_API_KEY` (SnapDeploy env var + GitHub Actions secret) to enable generative mode.
