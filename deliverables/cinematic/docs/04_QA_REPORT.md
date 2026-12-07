# Production QA report

Checked on 7 Dec 2026 against the final encodes.

## Technical

| Check | Result |
|---|---|
| Duration | 30.000 s video and audio (900 frames at 30 fps; 1408 AAC frames) |
| Video | H.264 High 4.1, 1920×1080, yuv420p, CRF 23 (visually identical to CRF 19 in side-by-side crops), about 25.8 MB |
| Audio | AAC-LC 192 kb/s, 48 kHz stereo |
| Loudness | −14.0 LUFS integrated, −1.5 dBFS peak (both versions) |
| Voice vs bed | Narration about −16 LUFS; music and SFX under the voice about −26 LUFS (about 10 dB of separation) via side-chain ducking |
| Start and end | Opens from black (−66 dB in the first 0.3 s); score decays to −41 dB in the last 0.2 s; the final brand card is still and fully readable from 28.4 s |

## Picture, by scene (frames inspected from the encoded file, see `storyboard_frames.jpg`)

- S1 Hook: real demo code in flying panels, circuitry ignites from the centre, title readable over a soft dark backing. Code ligatures turned off so `===` reads as typed.
- S2 Hidden risk: the real `supabase.js` lines 3 to 8; red only on line 7 and its tag, plus the SQL interpolation in `products.js`. Collapses to a point and hands over to the reveal at 8.00 s.
- S3 Reveal: the repository logo assembles (outline, nodes 3→2→1, cyan output), "Introducing", MANA'A, مناعة. Clears before the first product shot (fixed after the first pass, when the wordmark overlapped it).
- S4 Technology: three genuine production captures (scan progress, dashboard with 27 findings in 15 files, finding F-001 with line 7 highlighted). Mouse cursors in two captures were painted out (a first attempt left a visible patch on the dashboard; redone and re-checked).
- S5 Intelligence: genuine Gemini answer (badge "Live generative AI · Google Gemini · gemini-3.1-flash-lite") captured on the live site on 7 Dec 2026. Disclosed on screen as recorded in an earlier session. Gemini was returning HTTP 503 at production time, so no new answer was captured, and the knowledge-base fallback is not shown as AI.
- S6 Resolution: the product's own F-023 reviewed fix diff, then its verified result ("Functional test passed", 17 → 16). Green appears only on the product's own verified badge. No claim of guaranteed security.
- S7 Brand: logo, MANA'A | مناعة, "Build with AI." and "Launch with Confidence." timed with the narration (moved earlier after review so text and voice land together).

## Sync

Impacts and chimes are placed at exact sample positions in `audio_score.py` (reveal 8.00 s, verification chime 24.25 s, brand sting 26.00 s). Each title reveal is within 0.2 s of its narration line; the measured onset of the chime in the final mix is 24.24 s.

## Honesty

All findings, numbers, code and the AI answer are genuine and come from the repository or the live site. Nothing in the film was invented. The website, backend, Gemini configuration, hosting and deployment were not touched, and nothing was redeployed.

## Known limits

- The voice is high-quality open-weight TTS, not a human narrator. I could not listen to it here, so it was checked by phonemes, timing and level; a human listen is recommended.
- Production captures are 1424×840. They were upscaled 2× (Lanczos and light sharpening) and framed as floating panels, so the close-ups are slightly softer than native 1080p.
