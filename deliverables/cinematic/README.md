# MANA'A | مناعة: cinematic launch film

- `MANAA-CINEMATIC-LAUNCH-30S.mp4`: **recommended submission.** 30.000 s, 1920×1080, with British male narration, original music and sound design, and captions.
- `MANAA-CINEMATIC-LAUNCH-30S-NO-VO.mp4`: the same picture with music, SFX and captions, without narration.
- `MANAA-CINEMATIC-THUMBNAIL.png` / `.jpg`: 1920×1080 thumbnail (the final brand card).
- `docs/01_PRODUCTION_PLAN.md`: shot list, storyboard with timestamps, timing and audio plan.
- `docs/02_VO_SCRIPT.md`: final voice-over script with timings.
- `docs/03_AUDIO_LICENSING.md`: audio licensing and attribution.
- `docs/04_QA_REPORT.md`: production QA report.
- `docs/storyboard_frames.jpg`: frames from every scene of the final encode.
- `audio/`: stems (music, SFX, placed narration) and the raw narration lines.
- `source/src/`: editable sources.
  - `film.html`: the motion design; `render(t)` draws any frame. Open it with `?t=12.5` to view one moment, or with `?play` to play it.
  - `render.py`: renders frames with Playwright and FFmpeg.
  - `audio_score.py`: the score and sound design.
  - `make_vo.py`: the narration.
  - `mix.sh`: the mix.

## Rebuild

```
cd source/src
python3 render.py scene ../../a.mp4 0 450 && python3 render.py scene ../../b.mp4 450 900
python3 audio_score.py ../../audio && bash mix.sh
```

Then join the two parts with the FFmpeg concat demuxer and mux with `audio/mix_vo.wav`.

The earlier 30-second video (`deliverables/video/manaa-30s.mp4`) and the previous deck (in git history) are kept as backups.
