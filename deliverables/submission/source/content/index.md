# MANA'A | مناعة · Submission index

**Project:** MANA'A (مناعة), an AI-powered code security platform. *Build with AI. Launch with Confidence.*
**Team:** Aseel Sami Melebari (أصيل سامي مليباري) · Wahib Walaa Mohammed (وهيب ولاء محمد) · Ahmed Ashraf Bakhsh (أحمد أشرف بخش)
**Live app:** https://manaa-d9d9e.containers.snapdeploy.app (free hosting: after a quiet period the first visit shows a "container is sleeping" page for about 60 to 90 seconds, then the app loads)
**Source code:** https://github.com/yqwz1/hackathoon-team (public, branch `feature/manaa-mvp`)

As the organiser asked, all five days' tasks are in one folder, **one subfolder per day**. Folders 01 to 05 are the mandatory daily tasks; 06 is the promotional film; 07 is optional supporting evidence.

## What is where

| Folder | File | Status |
|---|---|---|
| 01 Day 1 Problem and Idea | `MANAA-Day1-Idea-Summary.pdf` (problem, people, solution, from → to, first version, success, risks; English and Arabic) | Mandatory |
| | `MANAA-Problem-Statement.pdf`, `MANAA-User-Persona.pdf`, `MANAA-Competitor-Analysis.pdf` | Supporting the Day 1 task |
| 02 Day 2 MVP Design | `MANAA-PRD-One-Page.pdf` (the organiser's seven sections) | Mandatory |
| | `MANAA-Initial-MVP-Screens-5-Dec-2026.pdf` (first build, unchanged) | Mandatory |
| | `MANAA-MVP-Brief-and-User-Flow.pdf` | Supporting |
| 03 Day 3 Brand Identity and Prototype | `MANAA-Brand-Identity-Guide.pdf` (organiser's stages 3 to 10 plus 11) | Mandatory |
| | `MANAA-Inspiration-Board.jpg`, `mockups/`, `logo/`, `social-posts/` | Brand assets |
| 04 Day 4 Product Development | `MANAA-Product-Development.pdf` (Vibe Coding, live app, AI agent, testing) | Mandatory |
| | `MANAA-App-Demo.mp4` (14 s recording of the live site, 8 Dec 2026; the Day 5 guide asks for 10 to 15 s) | Recommended (app video) |
| 05 Day 5 Final Presentation | `MANAA-NAMKKEN-2026.pptx` and `MANAA-NAMKKEN-2026.pdf` (16 slides, organiser's order) | Mandatory |
| | `MANAA-Presentation-Video.mp4` (84 s, the deck turned into motion, sound effects, no music) | Mandatory (Day 5 video) |
| 06 Promotional Video | `MANAA-CINEMATIC-LAUNCH-30S.mp4` (exactly 30 s) and thumbnail | Additional promotional asset |
| 07 Supporting Documents | architecture, methodology, test report, threat model, benchmark, UAT, audits, deployment guide, demo script, sample Security Passport, film notes, film without narration | Optional |

## How to fill in the submission form
See `MANAA-Submission-Form-Mapping.pdf` in this folder: every form field with the exact text, file or link to enter. Screenshots and the cover for the form are in `form-uploads/`.

## Which video is which
- **Required for the official submission:** `05 …/MANAA-Presentation-Video.mp4`. In the Day 5 session the organiser said the final project is submitted as a PowerPoint and a video exported from that same presentation; the Day 5 guide specifies it (every slide in order, 4 to 6.5 s each, 1920 × 1080, 30 fps, H.264, sound effects, no music). Narration was described as optional.
- **Inside the PowerPoint:** `MANAA-App-Demo.mp4` is embedded on slide 9 (the guide's "demo" slide reserves a place for an app video). The presentation video plays it inside the slide frame at its full 14 s, within the guide's 10 to 15 s.
- **Additional promotional asset:** the 30-second cinematic launch film, unchanged. The course page says participants turn their presentation into a 30-second video; the film matches that length, but it is not a slide-by-slide animation, so it is kept as a separate asset.
- **Optional:** the film without narration (folder 07).

## Honest provenance
- The project repository starts on **5 Dec 2026**, after the live sessions (22 to 30 Nov). No earlier files exist in it, and none were recreated or backdated.
- Original project documents carry their first commit date and hash in their header.
- Documents marked **"Prepared 8 Dec 2026 for the final submission"** were assembled from existing evidence: the Day 1 idea summary, the brand identity guide with its inspiration board and social posts, the product development summary, the app demo and presentation videos, and this index.
- The initial MVP screens are the genuine first build (commit 0a9d0ed, 5 Dec 2026), unchanged. MANA'A did not use separate Figma mockups.

## Known limitations (disclosed)
- **Live AI:** Google Gemini (`gemini-3.1-flash-lite`, free tier). Live CI on 7 Dec: 12/12 in the morning run, 7/12 later when Google returned temporary overload errors (HTTP 503). Production was unavailable on the afternoon of 7 Dec and answered live again on 8 Dec 2026 (shown on slides 8 and 9 and in the Day 4 PDF). When Gemini is unavailable the app answers from its knowledge base and labels it as rule-based. 23 mocked tests are reported separately.
- **Accuracy figures** come from synthetic evaluation sets written by the rule author; they are not a real-world accuracy claim. Static analysis cannot prove an app is secure.
- **Uploads** of private projects are off on the public site; the bundled demo projects show the full flow.

---

# Requirements compliance matrix

## Official sources reviewed on 8 Dec 2026 (signed in as a registered participant)

| ID | Source |
|---|---|
| S1 | Course page nmkkn.com/courses/ai-hackathon (day plan; "تحوّله لفيديو 30 ثانية") |
| S2 | Lesson "تسليم مهام الهاكاثون 🚀" (Days 1 to 5): Google Drive folder, one folder per day, access for the NAMKKEN team |
| S3 | Lesson "تسليم مشروع النهائي": official link only, same registered phone number, add all team members, publish or keep private |
| S4 | Submission form nmkkn.com/courses/ai-hackathon/submit: team of 2 to 6 by registered email; categories الفكرة والمشكلة، الـ MVP، الهوية البصرية، البروتوتايب أو الوكيل الذكي، العرض; deadline Wed 9 Dec, 12:00 AM Riyadh |
| S5 | Day 2 PDF "صمّم.. قبل لا تبني" (PRD: one page, seven sections) |
| S6 | Day 3 PDF "دليل الهوية خطوة بخطوة" (eleven stages) |
| S7 | Day 4 PDF "من الـ MVP لتطبيق شغّال بالـ Vibe Coding" (four tasks: problem, MVP screens, identity guide, Vibe Coding with a live link and an assistant) |
| S8 | Day 5 PDF "دليل بناء عرضك التقديمي" (16-slide order, title rules, video prompt) |
| S9 | Day 1 PDFs "اختر مشروعك صح", "فكّر صح واسأل صح" |
| S10 | Day 5 session recording (YouTube 4psVWTHCxsA), read through YouTube's automatic Arabic transcript: Day 5 deliverables are a PowerPoint and a video exported from it; narration optional; any template source allowed; daily uploads not required; free tools allowed |

Not reviewed: the Day 1 to 4 recordings, the Telegram and WhatsApp groups (not accessible), and any published judging criteria (none were found; the Day 5 session only says a judging committee will choose the winners). No official PowerPoint template exists: S8 and S10 point to Behance, Dribbble, Figma Community, Pinterest and similar sources, so MANA'A's own identity is kept. No participant comments were used as requirements.

## By day

| Day | Requirement | Source | Class | Deliverable and location | Status | Limitation |
|---|---|---|---|---|---|---|
| All | One Drive folder, one subfolder per day, viewable by NAMKKEN | S2 | Mandatory | This package | Ready | Upload and sharing are manual |
| All | Submit only via the official link with the registered phone; add all members | S3, S4 | Mandatory | Manual | To do | Needs the team |
| 1 | Problem and idea: problem sentence, user, promise | S7 task 1, S9 | Mandatory | 01: idea summary | Complete | Prepared 8 Dec from 5 Dec documents |
| 1 | Supporting research | S9 | Recommended | 01: problem statement, persona, competitor analysis | Complete | Persona is a proposal, not interviews |
| 2 | One-page PRD with seven sections | S5 | Mandatory | 02: PRD (problem, user, goal and metric, 3 features, journey, out of scope, tools and constraints) | Complete | Placed in Day 2, where the organiser teaches it |
| 2 | MVP screens | S7 task 2 | Mandatory | 02: initial MVP screens PDF | Complete | Screens from 5 Dec code, not Figma |
| 3 | Identity guide: PDF stages 3 to 10 and the Day 3 session's eight components, including app mockups | S6, S7 task 3, Day 3 session | Mandatory | 03: brand guide, mockups | Complete | Session and PDF lists differ slightly (mockup vs screens); both are covered |
| 3 | Prototype or AI agent | S4 | Mandatory (one of the two) | Live app with MANA'A Intelligence | Complete | A separate Figma prototype is not required by S4 |
| 4 | Working app with a link, built with Vibe Coding, with an assistant | S7 task 4, S1 | Mandatory | 04: product development PDF; live link | Complete | Free hosting sleeps when idle |
| 4 | App video for the demo slide (10 to 15 s) | S8 | Recommended | 04: app demo video, 14 s; embedded on slide 9 | Complete | Made from real screenshots; waits shortened |
| 5 | Editable PowerPoint | S8, S10 | Mandatory | 05: PPTX and PDF | Complete | |
| 5 | Video exported from the presentation | S8, S10 | Mandatory | 05: presentation video, 84 s | Complete | Length follows S8 (4 to 6.5 s per slide; demo slide 15 s), not the 30 s on S1 |
| 5 | 30-second video | S1 | Recommended | 06: cinematic film, 30.000 s | Complete | Unchanged |
| Bonus | Security Passport, UAT 33/33, benchmark, threat model, bilingual RTL, cinematic film | | Bonus | 07 | Complete | |

## Presentation: slide by slide against the Day 5 guide (S8)

| # | Guide (content source) | MANA'A slide | Status |
|---|---|---|---|
| 1 | Cover: app name, one line on what it does, the names | MANA'A مناعة, one line, tagline, three names with equal weight | Matches |
| 2 | Problem | "AI sped up building, not security review" with sourced evidence | Matches |
| 3 | Solution | "Scan, understand and fix with evidence" | Matches |
| 4 | Target audience | "Who it is for" (Sara and Omar, stated as proposed) | Matches |
| 5 | Value proposition (from → to) | "From ignored reports to verified fixes" | Matches |
| 6 | First version and features | "The first version", three features, live screenshot | Matches |
| 7 | App screens | "App screens", four live captures from 8 Dec | Matches |
| 8 | AI assistant: name, task, example | "MANA'A Intelligence", task, real example, live answer from 8 Dec, 503 disclosure | Matches |
| 9 | Demo: place for the app video | "Live demo", embedded recording of the live site | Matches |
| 10 | Inspiration board | "Inspiration board" | Matches (added) |
| 11 | Logo, colours, fonts | "Logo, colours and fonts" | Matches |
| 12 | Identity in the real world (mockups) | "The identity in use": social posts and the live landing page | Matches |
| 13 | Competitive advantage, general comparison **without competitor names** | "Honest, bilingual evidence sets MANA'A apart": typical tools vs MANA'A, no names | Matches (names removed) |
| 14 | Success and risks | "It works, within honest limits": benchmark, test results, risks, Gemini disclosure | Matches |
| 15 | Tools used, which day and what for | "Tools we used", by daily task | Matches (added) |
| 16 | Try the app: name and link | "Try MANA'A", link, QR, repository, team | Matches |

Title rules from S8 were applied: idea, competitive and success slides state the conclusion in 5 to 10 words; product, identity and closing slides use short titles; no dashes or colons in titles. The visual identity is MANA'A's own (S8 and S10 leave the template choice to participants).

## Final verification (8 Dec 2026)

| Check | Result |
|---|---|
| PDFs | all open; page counts checked |
| PowerPoint | opens; 16 slides; passes the package validator; rendered and inspected slide by slide |
| Videos | presentation video 84.0 s, app demo 14.0 s (plays inside slide 9), cinematic film 30.000 s (unchanged, same checksum as the 7 Dec commit) |
| Team names | correct in deck, PDF, videos and documents; the earlier misspelling appears nowhere |
| Links and QR | live app health check OK with AI available; repository public; QR on slide 16 decodes to the live app |
| Credentials and personal data | text of every document and the deck scanned for API keys, tokens, private keys, emails and phone numbers: none |
| Drafts and duplicates | none; the earlier 30-second video and earlier deck versions are excluded |
