# UAT feedback — implementation and acceptance report

Browser results: production Docker image in GitHub Actions (live Gitleaks and OSV), run at 2026-12-06T19:53:07Z against `http://127.0.0.1:8000`. Backend results: `pytest tests/test_uat.py` (local run 2026-12-06; the same tests run in the CI backend job).

Every “Actual” value below is copied from the recorded results; nothing was entered by hand.

## Summary

| # | Item | Status | Browser tests | Backend tests |
|---|---|---|---|---|
| 1 | Scan progress and automatic navigation | PASS | UAT-01a, UAT-01b, UAT-01c, UAT-01d, UAT-01e | 2/2 passed |
| 2 | Security explanation accuracy | PASS | UAT-02 | 9/9 passed |
| 3 | Finding-specific remediation | PASS | UAT-03 | 2/2 passed |
| 4 | Product scope on the landing page | PASS | UAT-04, UAT-04b | 1/1 passed |
| 5 | AI availability | PASS | UAT-05a, UAT-05b, UAT-05c | 1/1 passed |
| 6 | Invalid finding identifiers | PASS | UAT-06a, UAT-06b, UAT-06c | 3/3 passed |
| 7 | Arabic localisation | PASS | UAT-07, UAT-14, UAT-18 | 2/2 passed |
| 8 | File coverage transparency | PASS | UAT-08 | 3/3 passed |
| 9 | Filtered result count | PASS | UAT-09a, UAT-09b, UAT-09c | — |
| 10 | Filters in the URL | PASS | UAT-10a, UAT-10b, UAT-10c | — |
| 11 | Upload interface flicker | PASS | UAT-11a, UAT-11b | — |
| 12 | Functional test statuses | PASS | UAT-12 | 2/2 passed |
| 13 | Human-in-the-loop review | PASS | UAT-13 | 1/1 passed |
| 14 | Security Passport clarity | PASS | UAT-14, UAT-17 | 1/1 passed |
| 15 | Accessible evaluation evidence | PASS | UAT-15 | 1/1 passed |
| 16 | Architecture table view | PASS | UAT-16 | — |
| 17 | Preserve working features (regressions) | PASS | UAT-17, UAT-00 | 1/1 passed |

## 1. Scan progress and automatic navigation

**Original problem.** After a demo scan completed, the progress page stayed on “Scanning” and the user had to open the results manually.

**Root cause.** Reproduced on the live site: polling stopped correctly on `completed` and `navigate()` was called, but React Router 7 runs navigations as a transition, so the old screen stays visible until the next page's lazily-loaded code (the 415 KB Dashboard bundle) has downloaded. On the 0.25 vCPU host behind Cloudflare that took many seconds, with no indication. Secondary risks: one failed or hung request stopped polling for good (no timeout, no retry), and double clicks could start two scans.

**Implemented solution.** Results bundle is prefetched when a scan starts; navigation happens immediately on completion; each status request has a 15 s timeout and failures retry with exponential backoff (max 10 s) while showing the last real update; polling resumes on tab focus/online; last status is cached per scan so a refresh resumes; heading switches to “Scan complete — opening the results” with an always-available “Open results” link and a slow-navigation notice; lazy-load failures show a reload action; duplicate starts are blocked in the client and the server returns the already-running scan for the same demo. Elapsed time comes from the server clock; no percentage is shown.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-01a | auto-navigates to results after completion | URL /scan/<id> with dashboard | /scan/scan_7e5b8fd4d4b24f8c in 3.3s | PASS |
| UAT-01b | recovers from slow + interrupted status requests | retry notice shown, then auto-navigation | retry notice seen; navigated after 5 polls | PASS |
| UAT-01c | progress survives a page refresh | same scan continues and opens | resumed scan scan_cce1e2b6bc7448de; last-update line shown=True | PASS |
| UAT-01d | scanner failure is shown, no navigation | failure message, stays on progress | message=True, url=/scan/scan_03cd7aa9ead34925/progress | PASS |
| UAT-01e | double click starts one scan | 1 scan for the session | 1 scan(s), 1 POST(s) | PASS |
| backend `test_uat01_*` | API / unit acceptance tests | all pass | 2/2 passed | PASS |

**Remaining limitations.** Behind the host's free-tier sleep, the very first request after 15 idle minutes still waits for the container to wake (60–90 s).

## 2. Security explanation accuracy

**Original problem.** The public product-read policy in the corrected demo was described as allowing unauthorised reading or modification.

**Root cause.** Explanations came from one generic text per category (`supabase-misconfiguration`), regardless of what the policy grants.

**Implemented solution.** A parser reads the full CREATE POLICY statement (command, roles, USING/WITH CHECK; PostgreSQL defaults ALL / PUBLIC). SELECT-only policies are explained as read-only, rated low, kept as “manual review required”, and ask a human whether the data is meant to be public; write policies state exactly which command is granted to whom. All rules now have their own explanation in English and Arabic with the same technical content.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-02 | public SELECT policy explained as read-only, needs human decision | read-only wording + context prompt | A SELECT-only policy lets anyone — including visitors using the public anon key read every | PASS |
| backend `test_uat02_*` | API / unit acceptance tests | all pass | 9/9 passed | PASS |

**Remaining limitations.** Only SQL in the project is read; live database grants and column contents are not inspected.

## 3. Finding-specific remediation

**Original problem.** Recommendations were generic and repetitive.

**Root cause.** Remediation text was the category's single “fix” sentence.

**Implemented solution.** Each finding now has: what was detected, why, the concrete evidence, impact supported by the evidence, specific remediation steps, verification steps and remaining limitations (EN/AR). Service-role exposure → remove from client, rotate, server-side secret, review permissions; public SELECT → decide intent, check columns, restrict only if needed.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-03 | service-role finding has specific remediation and all sections | 6 sections; rotate + anon-key steps | 6 sections; 4 steps | PASS |
| backend `test_uat03_*` | API / unit acceptance tests | all pass | 2/2 passed | PASS |

**Remaining limitations.** Explanations are curated per rule; an unknown future rule falls back to its category text and says so.

## 4. Product scope on the landing page

**Original problem.** The landing page suggested users could scan their own projects although uploads are disabled.

**Root cause.** The hero always showed “Start security scan” regardless of server configuration.

**Implemented solution.** Landing and start pages read `/api/config`. With uploads disabled: primary CTA “Try interactive demo” / “جرّب الفحص الأمني”, a note that the public version is a controlled demo with two bundled projects and that uploads are disabled for security. With uploads enabled the original CTAs return.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-04 | landing states controlled demo, no upload CTA | demo CTA first; 'two bundled demonstration projects'; uploads disabled stated | no upload CTA=True | PASS |
| UAT-04b | Arabic primary CTA | جرّب الفحص الأمني | جرّب الفحص الأمني | PASS |
| backend `test_uat04_05_*` | API / unit acceptance tests | all pass | 1/1 passed | PASS |

**Remaining limitations.** —

## 5. AI availability

**Original problem.** The assistant mode was not communicated.

**Root cause.** Only a small note on the assistant page, and nothing on the landing page.

**Implemented solution.** The server reports the assistant mode; landing and assistant pages show it (Arabic wording as suggested). Every answer is labelled rule-based, generative, or a finding-reference check. Anthropic integration and fallback unchanged.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-05a | landing shows actual assistant mode | knowledge-base mode text (no API key) | This demo currently runs a security assistant based on a curated knowledge base. | PASS |
| UAT-05b | assistant page shows actual mode | knowledge-base banner | This demo currently runs a security assistant based on a curated knowledge base. | PASS |
| UAT-05c | Arabic assistant mode wording | تعمل النسخة التجريبية حاليًا بمساعد أمني قائم على قاعدة معرفية… | تعمل النسخة التجريبية حاليًا بمساعد أمني قائم على قاعدة معرف | PASS |
| backend `test_uat05_*` | API / unit acceptance tests | all pass | 1/1 passed | PASS |

**Remaining limitations.** Generative mode needs the owner's API key; not activated (no purchase).

## 6. Invalid finding identifiers

**Original problem.** “اشرح F-999” returned a generic priority list.

**Root cause.** Unknown IDs were silently filtered out and the code fell through to the priority list.

**Implemented solution.** IDs are parsed in both languages (F-7, f-007, F‑999, Arabic-Indic digits), validated against the current session's scan; unknown IDs get a localised message with three real suggestions and are never linked or substituted; mixed questions answer the valid IDs and list the invalid ones. Same check before any generative call (which is then skipped).

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-06a | EN: unknown F-999 reported, suggestions given, not linked | does not exist + 3 suggestions | Finding not in this scan  Finding F-999 does not exist in the current scan. You can ask about one of these instead: F-00 | PASS |
| UAT-06b | mixed valid/invalid: valid explained + notice | rule-based answer for F-001 + notice for F-998 | Rule-based answer — not generative AI | PASS |
| UAT-06c | Arabic: unknown F-999 | النتيجة F-999 غير موجودة في الفحص الحالي… | النتيجة غير موجودة في هذا الفحص  النتيجة F-999 غير موجودة في الفحص الحالي. يمكنك طلب شرح إ | PASS |
| backend `test_uat06_*` | API / unit acceptance tests | all pass | 3/3 passed | PASS |

**Remaining limitations.** —

## 7. Arabic localisation

**Original problem.** Internal keys such as `eng.gitleaks+detect-secrets` and English text appeared in Arabic screens.

**Root cause.** Dynamic keys had no safe fallback; backend notes, architecture evidence and external scanner titles had no Arabic version.

**Implemented solution.** Safe lookup for dynamic keys (never shows a raw key); Arabic for coverage notes, architecture evidence/method, external secret and advisory titles (short technical identifiers kept); scanner rule messages shown labelled as original English. Automated check on 24 screen/language pairs for raw keys, page direction and runs of ≥6 English words in Arabic mode.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-07 | no raw translation keys; correct direction on 24 screen/language pairs | 0 problems | 0 | PASS |
| UAT-14 | Arabic passport title | جواز الأمان — تقرير فحص أمني آلي | جواز الأمان — تقرير فحص أمني آلي | PASS |
| UAT-18 | mobile Arabic: no horizontal overflow, filtered count in Arabic | 0 overflowing screens; 'عرض … من أصل …' | 0; عرض 14 من أصل 27 نتيجة | PASS |
| backend `test_uat07_*` | API / unit acceptance tests | all pass | 2/2 passed | PASS |

**Remaining limitations.** Original scanner rule messages and OSV advisory summaries are shown in English, labelled as such.

## 8. File coverage transparency

**Original problem.** The report said 15 of 19 files were analysed but did not explain the rest.

**Root cause.** Coverage only counted language files and “unsupported”; config, dependency files and exclusions were not classified.

**Implemented solution.** Every discovered file gets one primary class (source, configuration, dependency, unsupported, excluded, skipped) with a reason, derived from the inventory and Semgrep's own list of scanned/errored paths; classes always add up to the total. Engine scopes are listed separately and their overlap is explained. Same component on dashboard and passport.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-08 | coverage classes reconcile on dashboard | sum = 19 | 15+1+2+1+0+0 = 19 | PASS |
| backend `test_uat08_*` | API / unit acceptance tests | all pass | 3/3 passed | PASS |

**Remaining limitations.** Gitleaks may apply its own built-in path allowlist inside the secret-scanner scope.

## 9. Filtered result count

**Original problem.** Filters and search did not show how many results were visible.

**Root cause.** No count was rendered.

**Implemented solution.** “Showing X of Y findings” / “عرض X من أصل Y نتيجة” for severity, scanner, search, ID, review status, combinations and empty results, with a reset action.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-09a | count updates for severity filter | Showing 3 of 27 findings | Showing 3 of 27 findings | PASS |
| UAT-09b | combined filter (severity + ID search) | Showing 1 of 27 findings | Showing 1 of 27 findings | PASS |
| UAT-09c | empty result shows 0 of total and reset works | Showing 0 of 27 findings → reset | Showing 0 of 27 findings; url after reset=/scan/scan_9e637be6eb2844b8/findings | PASS |

**Remaining limitations.** —

## 10. Filters in the URL

**Original problem.** Filters were lost on refresh and could not be navigated with back/forward.

**Root cause.** Filter state lived only in component memory.

**Implemented solution.** Severity, scanner, review status and a sanitised search (≤80 safe characters) live in the query string; invalid values are ignored with a notice; reset clears the URL. No code, secrets or session data are ever written to the URL.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-10a | filters restored after refresh | same URL and count | sev=critical&q=F-001 → Showing 1 of 27 findings | PASS |
| UAT-10b | browser back restores previous filter state | Showing 27 of 27 findings | Showing 27 of 27 findings | PASS |
| UAT-10c | invalid query parameters handled | ignored with a notice | notice=True | PASS |

**Remaining limitations.** Links still require the same browser session to open a scan (by design).

## 11. Upload interface flicker

**Original problem.** Upload controls appeared briefly before the server configuration loaded.

**Root cause.** The page rendered upload controls while config was null.

**Implemented solution.** Explicit states: loading (skeleton), enabled, disabled, unavailable (after 3 retries → disabled, secure default). Upload controls render only after the server confirms uploads are enabled.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-11a | delayed config: skeleton, never upload controls | 0 file inputs at every sample | 0 | PASS |
| UAT-11b | config unavailable: secure disabled default | disabled message, no file input | 0 | PASS |

**Remaining limitations.** —

## 12. Functional test statuses

**Original problem.** “0 functional tests passed” did not say whether tests had run.

**Root cause.** Only a passed count existed.

**Implemented solution.** Per finding and in totals: Not run / Passed / Failed / Not available, separate from the static re-check (Not re-checked / Still detected / No longer detected). Passed only when an executed test passed; uploads never get tests.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-12 | functional test states shown separately | 4 explicit states summing to findings | {'not_run': '6', 'passed': '0', 'failed': '0', 'not_available': '21'} | PASS |
| backend `test_uat12_*` | API / unit acceptance tests | all pass | 2/2 passed | PASS |

**Remaining limitations.** Defensive tests exist only for five reviewed rule/file pairs in the demo.

## 13. Human-in-the-loop review

**Original problem.** No way to record that a finding (e.g. a public catalogue) is intended behaviour.

**Root cause.** Feature did not exist.

**Implemented solution.** Review statuses (confirmed issue, intended behaviour, false positive, accepted risk, requires further investigation) with a required explanation (≥10 characters), timestamps, edit history and reset. Stored beside the scanner evidence, labelled “Human review decision”, filterable, counted, and included in the Security Passport; session-scoped and deleted with the scan.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-13 | review: explanation required, labelled human, filterable, in passport, resettable | refuse short note; save; filter=1; in report; reset | {'short_refused': True, 'filter': 'Showing 1 of 1 findings', 'in_report': True} | PASS |
| backend `test_uat13_*` | API / unit acceptance tests | all pass | 1/1 passed | PASS |

**Remaining limitations.** Decisions are anonymous (no accounts) and live only as long as the scan (retention period).

## 14. Security Passport clarity

**Original problem.** The passport could be read as a certification.

**Root cause.** Title and disclaimer were short and English-only.

**Implemented solution.** Title “Security Passport — Automated Security Assessment Report” / “جواز الأمان — تقرير فحص أمني آلي”, a four-point “what this report is” box and a fully translated disclaimer, on screen and in print.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-14 | Arabic passport title | جواز الأمان — تقرير فحص أمني آلي | جواز الأمان — تقرير فحص أمني آلي | PASS |
| UAT-17 | preserved: ID search, scanner filter, map selection, diff preview, passport | all true | {'id_search': True, 'scanner_filter': True, 'map_select': True, 'diff': True, 'passport': True} | PASS |
| backend `test_uat14_*` | API / unit acceptance tests | all pass | 1/1 passed | PASS |

**Remaining limitations.** —

## 15. Accessible evaluation evidence

**Original problem.** The methodology page pointed to repository file paths.

**Root cause.** No in-app evidence.

**Implemented solution.** Sanitised evidence generated from the recorded runs (`eval/build_public_evidence.py`) is served at `/api/evaluation`, shown on the Methodology page (protocol, dataset scope, counts, precision/recall/F1, every FP/FN, limitations, versions, dates) with JSON and Markdown downloads. Original and held-out sets are kept separate.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-15 | evaluation evidence readable and downloadable | 96.8% / 90.9% / 93.8%, FP 1, FN 3, download 200 | {'precision': '96.8%', 'recall': '90.9%', 'f1': '93.8%', 'fp': '1', 'fn': '3'}, download 200 | PASS |
| backend `test_uat15_*` | API / unit acceptance tests | all pass | 1/1 passed | PASS |

**Remaining limitations.** Small synthetic benchmark — not a real-world accuracy estimate (stated on the page).

## 16. Architecture table view

**Original problem.** The graph was the only view.

**Root cause.** No accessible alternative.

**Implemented solution.** Graph/Table toggle (state in URL). The table uses the same nodes and edges: path, type, relationships, finding count (link to filtered findings), highest severity, confirmed/inferred counts; sortable, filterable, searchable.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-16 | table view: rows, search, link to findings | rows > 0; search narrows; navigates to filtered findings | 18 rows → 1; /scan/scan_9e637be6eb2844b8/findings?q=src%2Fserver%2Froutes%2Fproducts.js | PASS |

**Remaining limitations.** —

## 17. Preserve working features (regressions)

**Original problem.** —

**Root cause.** —

**Implemented solution.** Regression checks for ID search, severity and scanner filters, map selection, diff preview and the passport; finding counts are produced by the scans, never hardcoded.

| Test ID | Acceptance criterion | Expected | Actual | Result |
|---|---|---|---|---|
| UAT-17 | preserved: ID search, scanner filter, map selection, diff preview, passport | all true | {'id_search': True, 'scanner_filter': True, 'map_select': True, 'diff': True, 'passport': True} | PASS |
| UAT-00 | no JavaScript page errors in the main session | 0 | 0 | PASS |
| backend `test_uat17_*` | API / unit acceptance tests | all pass | 1/1 passed | PASS |

**Remaining limitations.** —
