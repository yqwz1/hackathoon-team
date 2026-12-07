# Audio licensing and attribution

No commercial or copyrighted music, samples or sound libraries were used. Nothing was purchased.

| Element | Source | Licence |
|---|---|---|
| Music score (pad, pulse, bass, bells) | Original, synthesised for this film from sine waves and seeded noise by `source/src/audio_score.py` (numpy/scipy) | Original work of the MANA'A team, free to use with the film |
| Sound design (riser, reveal hit, UI ticks, scan sweep, whooshes, verification chime, brand sting) | Original, same script | Same as above |
| Narration | Generated with Kokoro-82M (hexgrad), voice `bm_george`, run locally through `kokoro-onnx` 0.6.1 (`source/src/make_vo.py`) | Kokoro model and voices: Apache License 2.0. kokoro-onnx: MIT. Phonemes from espeak-ng (GPL-3.0), used as a tool only; its licence does not attach to the generated audio. |
| Voice | Synthetic voice; not a clone or imitation of any real person or celebrity | n/a |
| Processing and mix | FFmpeg filters (EQ, de-esser, compressor, small room, side-chain ducking, loudnorm) | Tool only |

Fonts in the picture: Inter, IBM Plex Sans Arabic, JetBrains Mono, all SIL Open Font License 1.1 (licence files in `source/src/fonts/`).
Picture sources: the MANA'A logo from this repository and genuine screenshots of the production site (https://manaa-d9d9e.containers.snapdeploy.app), plus code from the repository's fictional demo project (`demo/shopfront-vulnerable`).

Stems in `audio/`: `music.flac`, `sfx.flac`, `vo_norm.flac` (placed, processed narration) and the raw narration lines in `audio/vo_lines/`.
