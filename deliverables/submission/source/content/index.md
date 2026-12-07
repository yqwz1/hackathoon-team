# MANA'A | مناعة · Submission index

**Project:** MANA'A (مناعة), an AI-powered code security platform. *Build with AI. Launch with Confidence.*
**Team:** Aseel Sami Melebari (أصيل سامي مليباري) · Wahib Walaa Mohammed (وهيب ولاء محمد) · Ahmed Ashraf Bakhsh (أحمد أشرف بخش)
**Live app:** https://manaa-d9d9e.containers.snapdeploy.app (free hosting: the first visit after a quiet period shows a "container is sleeping" page for about 60 to 90 seconds, then the app loads)
**Source code:** https://github.com/yqwz1/hackathoon-team (public, branch `feature/manaa-mvp`)

The folder is organised the way the organiser asked: all five days' tasks in one folder, **one subfolder per day**. Mandatory items are in folders 01 to 06; folder 07 is optional supporting evidence.

## Mandatory deliverables and where they are

| Day | Deliverable | File |
|---|---|---|
| 1 | Idea summary: problem, people, solution, value, first version, success, risks (English and Arabic) | `01 Problem and Idea - Day 1/MANAA-Day1-Idea-Summary.pdf` |
| 1 | Problem statement with sources; target audience and persona; competitor analysis | `01 …/MANAA-Problem-Statement.pdf`, `MANAA-User-Persona.pdf`, `MANAA-Competitor-Analysis.pdf` |
| 2 | One-page PRD (the organiser's seven sections) | `02 MVP Design - Day 2/MANAA-PRD-One-Page.pdf` |
| 2 | MVP brief and user flow | `02 …/MANAA-MVP-Brief-and-User-Flow.pdf` |
| 2 | Initial MVP screen designs (PDF), the first build captured on 5 Dec 2026 | `02 …/MANAA-Initial-MVP-Screens-5-Dec-2026.pdf` |
| 3 | Brand identity guide following the organiser's stages (story, inspiration board, colours, fonts, logo and icon, interface elements, screens, social posts, writing style) | `03 Brand Identity and Prototype - Day 3/MANAA-Brand-Identity-Guide.pdf` |
| 3 | Inspiration board, logo files, three social posts | `03 …/MANAA-Inspiration-Board.jpg`, `logo/`, `social-posts/` |
| 3 to 4 | Interactive prototype: the live app (see below) | link above; `04 …/MANAA-Product-Development.pdf` |
| 4 | Vibe Coding build, working app link, in-app AI agent, testing | `04 Product Development - Day 4/MANAA-Product-Development.pdf` (+ architecture, methodology, test report) |
| 5 | Final presentation, 16 slides | `05 Final Presentation - Day 5/MANAA-NAMKKEN-2026.pptx` and `.pdf` |
| 5 | Promotional video, exactly 30 s, 1920 × 1080 | `06 Promotional Video - Day 5/MANAA-CINEMATIC-LAUNCH-30S.mp4` (+ thumbnail) |

Optional supporting evidence (folder 07): threat model, benchmark results, UAT report, final audit, Gemini integration report, AI activation audit, deployment guide, demo script, sample Security Passport, launch film production notes, and the film without narration.

## Honest provenance
- The project repository starts on **5 Dec 2026**, after the live sessions (22 to 30 Nov). No earlier files exist in it, and none were recreated or backdated.
- Original project documents carry their first commit date and hash in their header.
- Documents marked **"Prepared 8 Dec 2026 for the final submission"** were assembled from existing evidence for this package: the Day 1 idea summary, the brand identity guide with its inspiration board and social posts, the product development summary and this index.
- The initial MVP screens are the genuine first build (commit 0a9d0ed, 5 Dec 2026), unchanged. MANA'A did not use separate Figma mockups.

## Known limitations (disclosed)
- **Live AI:** Google Gemini (`gemini-3.1-flash-lite`, free tier). Live CI on 7 Dec: 12/12 in the morning run, 7/12 later when Google returned temporary overload errors (HTTP 503). Production was unavailable on the afternoon of 7 Dec and answered live again on 8 Dec 2026. When Gemini is unavailable the app answers from its knowledge base and labels it as rule-based. 23 mocked tests are reported separately.
- **Accuracy figures** come from synthetic evaluation sets written by the rule author; they are not a real-world accuracy claim. Static analysis cannot prove an app is secure.
- **Uploads** of private projects are off on the public site; the bundled demo projects show the full flow.

---

# Requirements compliance matrix

## Official sources reviewed (8 Dec 2026, signed in as a registered participant)

| ID | Source | Type |
|---|---|---|
| S1 | Course page nmkkn.com/courses/ai-hackathon (day plan, what participants build) | Official |
| S2 | Lesson "تسليم مهام الهاكاثون 🚀" (Days 1 to 5) | Official instruction |
| S3 | Lesson "تسليم مشروع النهائي" | Official instruction |
| S4 | Submission form nmkkn.com/courses/ai-hackathon/submit | Official form |
| S5 | PDF "صمّم.. قبل لا تبني" (PRD guide, Day 2) | Official lesson file |
| S6 | PDF "دليل الهوية خطوة بخطوة" (identity guide, Day 3) | Official lesson file |
| S7 | PDF "من الـ MVP لتطبيق شغّال بالـ Vibe Coding" - Day 4 | Official lesson file |
| S8 | PDF "دليل بناء عرضك التقديمي" (presentation guide, Day 5) | Official lesson file |
| S9 | PDFs "اختر مشروعك صح", "فكّر صح واسأل صح" - Day 1 | Official lesson files |

Not reviewed: the five session recordings (YouTube live streams) and the Telegram and WhatsApp groups, which this audit could not open. No participant comments were used as requirements.

## Mandatory (official)

| # | Requirement | Source | MANA'A deliverable | Status |
|---|---|---|---|---|
| M1 | One Google Drive folder with all five days' tasks, each day in its own folder, viewable by the NAMKKEN team | S2 | This folder, organised by day | <span class="status-part">Ready; upload and sharing are a manual step</span> |
| M2 | Submit only through the official link, with the phone number used at registration | S3 | Manual step | <span class="status-part">To do by the team</span> |
| M3 | Team submissions add every member (2 to 6, by registered email); same team name for all | S3, S4 | Team listed above | <span class="status-part">To do in the form</span> |
| M4 | Day 1: problem and idea (problem sentence, user, promise) | S1, S7 task 1, S9 | Idea summary, problem statement, persona | <span class="status-done">Complete</span> |
| M5 | Day 2: MVP (one-page PRD with seven sections; MVP screens) | S5, S7 task 2 | PRD, MVP brief, initial screens PDF | <span class="status-done">Complete</span> |
| M6 | Day 3: identity guide (colours, fonts, logo, screens, posters) | S6, S7 task 3 | Brand identity guide, logo, inspiration board, social posts | <span class="status-done">Complete</span> |
| M7 | Day 4: working published app built with Vibe Coding, with an AI assistant | S7 task 4, S1 | Live app, MANA'A Intelligence, product development PDF | <span class="status-done">Complete</span> |
| M8 | Day 5: presentation | S1, S8 | 16-slide deck, PPTX and PDF | <span class="status-done">Complete</span> (see outline note) |
| M9 | Day 5: video of the project | S1, S8 | 30-second launch film | <span class="status-done">Complete</span> (see video note) |

## Optional

| # | Item | Source | Status |
|---|---|---|---|
| O1 | Daily task uploads through the Typeform links during the week | S2 ("missed a day? add it to the final project") | Not known whether done; not required for the final submission |
| O2 | Publish the project on nmkkn.com or keep it private (review only) | S3 | Team's choice in the form |
| O3 | Profile, skills, accounts, "open to work" and LinkedIn share card | S4 | Team's choice |

## Bonus contributions (beyond the requirements)
Security Passport PDF, user-acceptance suite (33/33), held-out benchmark, threat model, bilingual right-to-left interface, cinematic launch film with original score and narration.

## The organiser's identity stages (S6) and the "eight steps"
The organiser's guide has eleven stages. Stages 1 and 2 are the idea and the MVP; **stages 3 to 10 are the eight identity steps**; stage 11 is writing style. The brand guide follows all of them: 3 brand story, 4 inspiration board, 5 colours, 6 fonts, 7 logo and icon, 8 interface elements, 9 screens, 10 social posts, plus 11 writing style. (The audit could not confirm from a recording whether the session counted the eight steps exactly this way.)

## Presentation outline note (S8)
The organiser's guide suggests a 16-slide order. MANA'A's deck has 16 slides and covers most of it, with these differences:

| Suggested slide | MANA'A deck | Note |
|---|---|---|
| 1 Cover with names | 1 Cover (names on 16) | names are on the last slide |
| 2 to 5 Problem, solution, audience, value | 2 to 7 | covered |
| 6 to 8 First version, screens, AI assistant | 9, 11, 12 | covered |
| 9 Demo video of the app | 10 (journey) | no embedded app video |
| 10 Inspiration board | none | not in deck; in the brand guide |
| 11 Logo, colours, fonts | 13 | covered |
| 12 Identity in the real world | 13 (landing) | partly |
| 13 Competitive advantage **without competitor names** | 8 names GitHub Copilot Autofix and Snyk | differs from the guide |
| 14 Success and risks | 15 | covered |
| 15 Tools used on each day | 14 (engines) | not a per-day tools list |
| 16 Try the app: name and link | 16 (team + QR to the app) | covered |

These are suggestions in a prompt guide, not stated as scoring rules. The deck was left unchanged, as instructed.

## Video note (S1, S8)
The course page says the presentation becomes a **30-second video**. The Day 5 guide's video prompt instead describes turning every slide into motion at 4 to 6.5 seconds per slide, 1920 × 1080, 30 fps, H.264, with sound effects and no music. MANA'A's film is exactly 30.000 s, 1920 × 1080, 30 fps, H.264 + AAC, with narration, an original score and sound effects. It matches the stated 30-second length; it is a launch film rather than a slide-by-slide animation.

## Final verification (8 Dec 2026)

| Check | Result |
|---|---|
| All PDFs open | 24 of 24 open (page counts checked) |
| Presentation | 16 slides (PPTX and PDF) |
| Video | 30.000 s, 900 frames, 1920 × 1080, H.264, AAC stereo |
| Team names | correct in deck, PDF and documents; no "Whaib" anywhere |
| Links | live app answers (health check OK, engines and AI available); GitHub repository is public; deck QR decodes to the live app |
| Visual identity | all prepared documents use the MANA'A logo, colours and fonts |
| Credentials and personal data | scan of all document text for API keys, tokens, private keys, emails and phone numbers: none found |
| Disclosures | test results and Gemini availability stated above |
| Drafts and duplicates | no duplicate files; the earlier 30-second video and earlier deck versions are not included |
