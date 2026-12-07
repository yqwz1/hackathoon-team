# MANA'A — Final audit: live generative AI activation

Date: 7 Dec 2026 · Production: **https://manaa-d9d9e.containers.snapdeploy.app** (same URL and QR as before) ·
Branch `feature/manaa-mvp` · Production image `ghcr.io/yqwz1/hackathoon-team:latest-arm64` (app code from commit 7ca99f5)

## 1. Provider and model
- **Google Gemini API**, model **`gemini-3.1-flash-lite`** (stable), called over REST with structured JSON output.
- Configured only through environment variables: `AI_PROVIDER=gemini`, `GEMINI_MODEL`, `GEMINI_API_KEY`, `AI_ENABLED=true`,
  `AI_DEMO_ONLY=true`. Anthropic Claude remains an optional provider (`AI_PROVIDER=anthropic`); it is not configured.

## 2. Free tier and cost
- AI Studio project `manaa-hackathon` shows the **Free tier** badge; billing has not been set up (the "Set up billing"
  button was never clicked). No charges are possible on this project.
- Free-tier limits for the model (AI Studio → Rate Limit, 7 Dec 2026): 15 RPM, 250K TPM, 500 RPD.
- MANA'A's own limits are lower: 8/min, 200/day, 25 per browser session, 2 concurrent, ≤1,200 output tokens, 25 s timeout.
- SnapDeploy stays on the **free Small plan** (512 MB / 0.25 vCPU); no Always-On, Sprint Pack or paid size was selected.
  Deploy limit used today: 2 of 5 (two API restarts).

## 3. Integration status
| Area | Status |
|---|---|
| Production `/api/ai/status` | `mode: ai`, Google Gemini, `gemini-3.1-flash-lite`, `free_tier: true`, `demo_only: true`, `consent_required: true` |
| Assistant UI | three labelled modes: live generative AI · temporarily unavailable (knowledge-based answer shown) · knowledge-based |
| Live answers on production | verified in **English and Arabic** in a real browser (screenshots in `deliverables/screenshots/prod/`) |
| Hybrid engine | scanners detect; Gemini explains and prioritises grounded findings; it cannot change severity, evidence or reviews |

## 4. Live test results (real Gemini calls) — reported separately from mocked tests
- CI `live-integrations` run 47707049123: **12/12 Gemini tests passed** (model listed, grounded EN/AR, technical policy
  answer, follow-up, invalid ID with 0 calls, prompt injection in question and data, unsupported claims, no secrets or key
  sent, live error paths, session isolation).
- One earlier live failure (run 47706693063) is on record: valid CWE/OWASP citations outside the retrieved set were
  rejected. Fixed by a scan-wide list of citable references; invented sources are still rejected.
- Production, real browser: prioritisation question answered with IDs matching the real findings; F-017 policy explained
  with evidence/risks/unknowns; Arabic F-001 explanation; F-999 reported as nonexistent with no AI call; prompt
  injection refused, nothing changed.

Mocked: 23 backend tests and 16 UI checks against a mock server — see `docs/19_GEMINI_INTEGRATION_REPORT.md`.

## 5. Security and privacy controls
- Key only in GitHub Actions Secrets and SnapDeploy runtime env; sent only in the `x-goog-api-key` header. A scan of the
  Git history, deck and CI logs found no key (CI masks secrets; logs print only `***`).
- Consent required per browser session; disclosure that free-tier content may be used by Google; demo data only.
- Questions sanitised (emails, keys, credential URLs, long numbers, `password=` patterns); secret findings' evidence and
  matched code lines never sent; code snippets only with a separate per-question consent.
- Prompt-injection containment: project data and history wrapped as untrusted; schema-validated output; unknown IDs,
  advisories and invented sources rejected.
- The assistant never claims to verify vulnerabilities and every answer says the model does not test code.

## 6. Usage limits and fallback
Per-server daily, per-minute, per-session, concurrency, token and timeout limits; when any is hit, or Gemini returns
429/5xx/timeout/blocked/invalid output, the user gets the knowledge-based answer labelled "AI temporarily unavailable".
The app never switches to another (or paid) model or provider.

## 7. Regression
- Backend 123 passed / 21 skipped; front-end build; Semgrep rule tests — CI green on 7ca99f5.
- Deployed ARM64 image under 512 MB / 0.25 vCPU (CI run 47707049116): journey **56/56**, UAT **33/33**, peak **259 MiB**, no OOM.
- Production API verification 26/26. All 16 UAT improvements remain in the deployed image (33/33 in CI) and the
  user-visible ones were spot-checked on production in a real browser (`docs/11_TEST_REPORT.md`).

## 8. Deployment
- The existing container was updated **in place** (no deletion): SnapDeploy API restart via the token-scoped
  `snapdeploy-update.yml` workflow, which re-pulled `latest-arm64`. URL unchanged. Rollback tags: `arm64-d715115`
  (pre-Gemini), `arm64-7810697` (first Gemini release). Procedure in `docs/13_DEPLOYMENT_GUIDE.md`.
- Docker: ARM64 image ≈ 465 MB compressed (SnapDeploy registry check), well under the 1 GB free limit.

## 9. Deliverables
- `deliverables/deck/MANAA-NAMKKEN-2026.pptx` (+ PDF): 16 slides; slide 12 uses genuine production Gemini answers (EN/AR);
  slides 6, 9, 10 and 14 updated; benchmark, URL, QR (decodes to the live URL) and team placeholder preserved.
- `deliverables/video/manaa-30s.mp4`: exactly 30.0 s; AI scene is a real production Gemini answer.
- Docs: `19_GEMINI_INTEGRATION_REPORT.md`, this audit, updated `08`, `09`, `11`, `13`, PRD, README, checklist.

## 10. Remaining actions (owner)
- Add team member names (slide 16 placeholder and README).
- Open the URL 1–2 minutes before a live demo (free tier sleeps after 15 idle minutes).
- Optionally revoke the `SNAPDEPLOY_TOKEN` after the hackathon (or let it expire); keep `GEMINI_API_KEY` free-tier only.

## 11. Typography and language refinement (7 Dec 2026, commit 389c5d6 and later)
- **Arabic terminology** reviewed across all screens, the assistant, explanations, coverage notes, the Security Passport and evaluation labels: الكود / الكود المصدري / الكود المُولّد بالذكاء الاصطناعي / محركات الفحص / نتائج الفحص الأمني / التحليل الثابت; grammatical agreement fixed where the gender of the noun changed; awkward literal phrases rewritten (for example «عرض مُتحكَّم به» → «عرض تجريبي», «إنذار غير صحيح» → «إنذار كاذب», «استخبارات المكتبات» → «تحليل ثغرات المكتبات»).
- **New Arabic headline:** «اكتشف الثغرات الأمنية في الكود المُولّد بالذكاء الاصطناعي قبل أن يستغلها المهاجمون.»
- **Fonts:** Inter (English), IBM Plex Sans Arabic (Arabic), JetBrains Mono (code and identifiers), self-hosted with their OFL licences in `frontend/public/fonts/`; Arabic headings reduced and given more line height. Verified in the browser (`document.fonts`) and in the generated Security Passport PDF, which embeds exactly these families.
- **Punctuation:** dash separators removed from user-facing prose in the UI, backend explanations, rule-based assistant answers (lists now render as real bullets), OWASP labels (`A03:2021 Injection`), evaluation labels and benchmark summary, the deck and the video captions. Gemini's prompt now asks for the same terminology and punctuation.
- **Verification:** backend 123 passed / 21 skipped; CI green; journey 56/56 and UAT 33/33 on the real image (evidence run 47712940336); ARM64 image published and production restarted in place (same URL). On production: Arabic headline and IBM Plex Sans Arabic confirmed; live Gemini answers in Arabic and English re-captured for the deck and video. One request in this session returned a temporary provider error and was answered by the labelled knowledge-based fallback, as designed.
- **Resilience:** on 7 Dec Gemini returned intermittent 503s and timeouts (also seen in CI live run 47817549232, where 2 of 12 live tests fell back). The provider now retries once, after 1.5 s, for 500/502/503/504 only; 429 quota errors are never retried. Mocked tests cover both cases (125 backend tests pass).

## 12. Final visual redesign (7 Dec 2026, commits efd4e59 and c942b5e)
- **Identity:** AI × Cybersecurity palette (Cyber Black, Dark Navy, AI Violet, Lavender, Cyber Cyan; green only for verified states; severity colours unchanged). New shield + neural network logo and favicon.
- **All 12 screens redesigned:** landing (shield/neural centerpiece, pipeline steps, capability grid, new footer), start, live scan visual on the progress screen, dashboard summary card and stat tiles, findings table with severity edges, editor-style evidence panels, architecture map canvas, assistant chat surface with a neural avatar, fix pipeline on remediation/verification, Security Passport header, evaluation meters on Methodology. Routes and behaviour are unchanged.
- **QA:** before screenshots kept in `deliverables/screenshots-before-redesign/`; after screenshots from the real image in `deliverables/screenshots/`; side-by-side comparisons in `deliverables/before-after/`. 36 renders (EN/AR, desktop/mobile) with no horizontal overflow and no page errors.
- **Regression:** backend 125 passed / 21 skipped; journey 56/56 and UAT 33/33 locally and on the real image in CI (evidence run for efd4e59; ARM64 publish for c942b5e, peak 264 MiB within 512 MB).
- **Production:** redesigned build live at the same URL after two in-place API restarts; verified in a real browser (EN/AR landing, live scan visual, dashboard, finding detail, map, real CORS fix with functional test passed, Security Passport). Inter, IBM Plex Sans Arabic and JetBrains Mono confirmed loaded on production.
- **Gemini, latest:** CI live run 47829565142 (efd4e59): 7 of 12 Gemini tests passed; 5 returned Google HTTP 503 (provider_unavailable) and fell back as designed. On production the assistant showed the labelled fallback for every request between about 15:00 and 17:00 (Riyadh time); AI Studio shows usage far below the free limits (peak 104 of 500 requests per day), so these are Google capacity errors, not quota. Slide 12 and the video therefore use genuine production Gemini answers captured earlier on 7 Dec (before the redesign), disclosed on the slide.
- **Team (slide 16):** Aseel Sami Melebari, Wahib Walaa Mohammed, Ahmed Ashraf Bakhsh (أصيل سامي مليباري، وهيب ولاء محمد، أحمد أشرف بخش). No roles were added.
