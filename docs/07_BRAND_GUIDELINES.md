# Brand guidelines (8-part structure)

## 1. Brand story
"Mana'a" (مناعة) means *immunity*. Software built quickly with AI needs an immune system: something that notices what is wrong, explains it, and helps the body heal — without pretending to make it invincible.

## 2. Audience
AI-assisted builders: students, indie founders and small-startup developers in the Arabic-speaking world and beyond.

## 3. Positioning
The honest security companion for AI-built apps: real engines, plain language in Arabic and English, fixes you can verify. Not a certificate, not a score.

## 4. Logo
An original shield whose interior is a small neural network: three input nodes, two hidden nodes and one cyan output node that sits toward the shield's tip. It reads as protection (shield), artificial intelligence (layered, connected nodes) and one trusted outcome (the cyan node). The outline runs Lavender → AI Violet → Cyber Cyan on a Dark Navy fill. Sources: `frontend/public/favicon.svg`, `frontend/src/components/Logo.tsx`, deck asset `deliverables/deck/img/logo.png`. Minimum size 16 px; keep clear space equal to one node spacing.

## 5. Colours (AI × Cybersecurity system)
| Role | Hex | Use |
|---|---|---|
| Cyber Black | `#070A12` | page background (about 60% together with Dark Navy) |
| Dark Navy | `#111827` | panels and surfaces |
| AI Violet | `#8B5CF6` | primary actions, active navigation, brand accent (about 25% with Lavender) |
| Lavender | `#A78BFA` | accent text and icons on dark surfaces (readable contrast) |
| Cyber Cyan | `#22D3EE` | secondary accent, links, live activity, the logo's output node (about 10%) |
| Primary text | `#F8FAFC` | text |
| Verified green | `#34D399` | only for passed tests, completed engines and saved decisions |
| Severity | `#EF6666` / `#F6AA61` / `#E4C265` / `#72A9EB` | Critical / High / Medium / Low, unchanged |

The previous teal and emerald identity is retired. Gradients are limited to hairlines (violet → cyan frames and traces), soft background light fields and the primary button.

## 6. Typography
- **Inter** for the English interface (weights 400, 500, 600, 700; slight negative tracking).
- **IBM Plex Sans Arabic** for the Arabic interface (weights 400 to 700; no letter spacing, line height 1.75 for body text, 1.45 for headings; the Arabic hero is set smaller than the English one so it never dominates the page).
- **JetBrains Mono** for source code, file paths, finding IDs, commands and model names (ligatures off).
- Modular scale of about 1.25. All fonts are self-hosted from the `@fontsource` packages, with no third-party font requests; their SIL Open Font License texts ship in `frontend/public/fonts/`. The deck uses the same three families, and the video renders captions with Inter and IBM Plex Sans Arabic.

## 7. Visual system
- **Circuit-board backdrop:** a faint trace-and-via pattern under two soft violet and cyan light fields (static, no animation).
- **Shield and neural network centerpiece** on the landing page: the logo idea at scale, with circuit traces entering the shield and a real code finding with its reviewed fix in front.
- **Live scan visual:** one node per real pipeline stage around a shield; done = violet, running = cyan, failed = red. The sweep turns only while the server reports the scan as running. It never shows invented numbers.
- **Editor-style code panels** (file tab, CWE badge) for every real source excerpt, and a **fix pipeline** (suggested → applied → static re-check → functional test) driven only by the finding's real status.
- **Accent frame:** a 1 px violet → cyan border reserved for identity-carrying surfaces (hero code panel, summary card, assistant, passport). Radii are small (4 to 8 px).
- **Motion:** one slow orbit and node pulse on the landing page, the scan sweep, and a single scan line over the hero code; all respect reduced-motion settings.

The signature element is the **evidence line**: real source code with the flagged line marked by a severity bar. It appears in the landing hero, finding details and diffs. Structure carries meaning: severity is always colour + label (never colour alone); numbering appears only for real sequences; radii are small (6 px controls, 10 px panels). One orchestrated motion (the hero's finding → fix) and reduced-motion support.

## 8. Tone of voice
Plain, calm, precise. Say what was found, where, and how sure we are. Never over-promise ("secure", "guaranteed"). Errors explain what happened and what to do next. Arabic copy is written for readers, not machine-translated word for word.

Arabic terminology follows the words developers actually use: **الكود** (not الشيفرة), **الكود المصدري**, **الكود المُولّد بالذكاء الاصطناعي**, **محركات الفحص** for scanners, **نتائج الفحص الأمني** for findings, and **التحليل الثابت** for static analysis. Arabic hero: «اكتشف الثغرات الأمنية في الكود المُولّد بالذكاء الاصطناعي قبل أن يستغلها المهاجمون.»

Punctuation: user-facing prose in either language never uses hyphens, en dashes or em dashes as separators between phrases; commas, colons, semicolons or separate sentences are used instead. Hyphens stay where they are part of a name or value: code, URLs, model names (`gemini-3.1-flash-lite`), finding IDs (`F-001`), commands and configuration values. The live Gemini prompt carries the same terminology and punctuation rule.
