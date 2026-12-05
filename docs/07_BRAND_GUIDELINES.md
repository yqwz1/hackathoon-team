# Brand guidelines — draft (proposed 8-part structure until the organiser's template is available)

## 1. Brand story
"Mana'a" (مناعة) means *immunity*. Software built quickly with AI needs an immune system: something that notices what is wrong, explains it, and helps the body heal — without pretending to make it invincible.

## 2. Audience
AI-assisted builders: students, indie founders and small-startup developers in the Arabic-speaking world and beyond.

## 3. Positioning
The honest security companion for AI-built apps: real engines, plain language in Arabic and English, fixes you can verify. Not a certificate, not a score.

## 4. Logo
An original shield whose interior is a pair of code brackets with a slash: protection around code. Emerald stroke on the elevated navy surface; the slash in secondary teal. Source: `frontend/public/favicon.svg` and `frontend/src/components/Logo.tsx`. Minimum size 16 px; keep clear space equal to the bracket height.

## 5. Colours
| Role | Hex |
|---|---|
| Deep navy (background) | `#080F1C` |
| Elevated surface | `#111E30` |
| Primary emerald (primary actions, verified states) | `#31D9AD` |
| Secondary teal (links, secondary emphasis) | `#0EA5A5` |
| Primary text | `#F1F5F9` |
| Muted text | `#94A3B8` |
| Critical / High / Medium / Low | `#EF6666` / `#F6AA61` / `#E4C265` / `#72A9EB` |
Emerald is reserved for actions and verified outcomes, so it keeps its meaning.

## 6. Typography
IBM Plex Sans Arabic for all interface text in both scripts (one family, so Arabic and English feel like the same product); IBM Plex Mono only for real source code, paths and identifiers. Modular scale ≈ 1.25. Self-hosted (no third-party font requests).

## 7. Visual system
The signature element is the **evidence line**: real source code with the flagged line marked by a severity bar. It appears in the landing hero, finding details and diffs. Structure carries meaning: severity is always colour + label (never colour alone); numbering appears only for real sequences; radii are small (6 px controls, 10 px panels). One orchestrated motion (the hero's finding → fix) and reduced-motion support.

## 8. Tone of voice
Plain, calm, precise. Say what was found, where, and how sure we are. Never over-promise ("secure", "guaranteed"). Errors explain what happened and what to do next. Arabic copy is written for readers, not machine-translated word for word.
