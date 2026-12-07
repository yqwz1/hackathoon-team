# MANA'A | مناعة: Cinematic Launch Film (30 s)

Director's plan, written before production. Format: 1920×1080, 30 fps, exactly 900 frames (30.000 s), H.264 yuv420p, AAC 48 kHz stereo.

Emotional arc: Curiosity (S1) → Tension (S2) → Discovery (S3, S4) → Confidence (S5, S6) → Trust (S7).

## Look

- Ground: Cyber Black #070A12 with a slow-moving neural circuit field (orthogonal traces, nodes, travelling light pulses) drawn per frame on canvas. Dark Navy #111827 for glass panels.
- Light: AI Violet #8B5CF6 and Lavender #A78BFA carry "AI"; Cyber Cyan #22D3EE carries "insight". Red appears only on the vulnerable line in S2 (and the product's own red diff line in S6). Green appears only where the product itself shows verification (S6).
- Type: Inter (English display and captions), IBM Plex Sans Arabic (مناعة), JetBrains Mono (code). Kinetic type rises out of masks with soft tracking; no dash separators.
- Camera: every product shot is a genuine production screenshot of the redesigned site, floating in 3D depth, with continuous push, drift and parallax. No static browser frames, no cursor.
- Finish: vignette, controlled bloom, fine film grain.

## Shot list and storyboard

| Scene | Time | Frames | Picture | On-screen text | VO (start) |
|---|---|---|---|---|---|
| S1 Hook | 00:00–00:04 | 0–119 | Black to violet light. Circuit traces ignite from the centre. Three receding walls of streaming code (real lines from the demo project) accelerate past the camera; push-in. | "AI builds faster than ever." | 0.45 s "AI is changing the way we build." |
| S2 Hidden risk | 00:04–00:08 | 120–239 | Code slows and resolves into one editor panel: `src/client/lib/supabase.js` (the real demo file). Line 7 `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY` is struck by a red sweep; a second panel behind shows the SQL concatenation in `products.js`. Slow, tightening push on line 7; circuitry pulses dim. Ends collapsing to a single point of light. | "Speed should never compromise security." | 3.85 s "But faster development doesn't always mean safer code." |
| S3 Reveal | 00:08–00:11 | 240–329 | Impact at 8.00 s: light ring, the real shield logo draws its outline, its 3→2→1 network lights node by node, cyan output node fires. Wordmark rises beneath. | "Introducing MANA'A" / "مناعة" | 8.55 s "Introducing MANA'A." |
| S4 Technology | 00:11–00:17 | 330–509 | Three production shots in tilted glass frames with light-streak wipes: live scan (stage list), dashboard (27 findings in 15 files, 3 critical), finding F-001 with line 7 highlighted (pays off S2). | "Detect." "Analyse." "Understand." (one word per shot) | 11.55 s "Where artificial intelligence meets cybersecurity." |
| S5 Intelligence | 00:17–00:22 | 510–659 | Genuine Gemini answer about F-017 (badge "Live generative AI · Google Gemini · gemini-3.1-flash-lite"), slow scroll-push across evidence and limits. Discreet disclosure: recorded on the live site in an earlier session, 7 Dec 2026. | "Intelligence grounded in evidence." | 19.25 s "Detect vulnerabilities. Understand risks." |
| S6 Resolution | 00:22–00:26 | 660–779 | F-023 reviewed fix diff (`origin: "*"` → `ALLOWED_ORIGINS`), then the verified result: "Functional test passed", rescan 17 → 16. Green only on the product's own verified badge. | "Fix with confidence." | 22.85 s "Fix with confidence." |
| S7 Brand | 00:26–00:30 | 780–899 | Screens fall back into depth; circuitry converges into the logo with violet and cyan light and fine particles. Final lock-up holds still and readable from 28.4 s. | "MANA'A \| مناعة" "Build with AI." "Launch with Confidence." | 26.20 s "Build with AI. Launch with Confidence." |

## Timing plan

- Cuts land on beats of a 120 BPM grid (0.5 s); the reveal impact sits on 8.00 s, the brand sting on 26.00 s.
- VO lines are placed after the picture establishes each scene; S5's line carries into the intelligence footage so S6 can land "Fix with confidence" with the verification chime. This is the only timing adjustment and keeps every line's meaning.
- Every on-screen title is held at least 1.6 s; the end card is held 1.6 s untouched.

## Audio plan

- VO: Kokoro (open-weight TTS, Apache 2.0) British male voice `bm_george`, speed 0.9, MANA'A phonemised as /mɐnˈɑːʔɐ/ (مناعة). Post: high-pass, warmth shelf, presence lift, de-ess, gentle compression, short room reverb, normalised to about −16 LUFS.
- Score (original, synthesised in Python for this film):
  - S1 atmospheric pad (D minor), soft sub pulse from 0.5 s at 120 BPM, tick hats entering at 2 s.
  - S2 filtered pulse tightens, low dissonant cluster, noise riser and reverse swell into 8.00 s.
  - S3 reveal hit: sub boom, wide noise burst, metallic shimmer; pad resolves to D major colour.
  - S4 driving pulse with scan sweeps and soft UI ticks on each shot change.
  - S5 pad opens, sparse bell motif.
  - S6 verification chime at the "Functional test passed" moment.
  - S7 brand sting at 26.0 s, rising shimmer, final low bloom decaying to silence by 30.0 s.
- Mix: music side-chain ducked under VO (about 7 dB), SFX under −6 dBFS peaks, master around −14 LUFS integrated, true peak below −1 dBTP.
