"""Generate the narration lines with Kokoro (open-weight TTS, Apache 2.0) via kokoro-onnx.

Model files (free, no account): https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
  kokoro-v1.0.onnx, voices-v1.0.bin
Voice: bm_george (British English, male), speed 0.9.
MANA'A is phonemised as /mɐnˈɑːʔɐ/ to follow the Arabic مناعة.
Usage: python3 make_vo.py MODEL_DIR OUT_DIR
"""
import sys, os
import soundfile as sf
from kokoro_onnx import Kokoro

model_dir, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
k = Kokoro(os.path.join(model_dir, "kokoro-v1.0.onnx"), os.path.join(model_dir, "voices-v1.0.bin"))
LINES = {
    "l1": "AI is changing the way we build.",
    "l2": "But faster development doesn't always mean safer code.",
    "l3": "Introducing Manaa.",
    "l4": "Where artificial intelligence meets cybersecurity.",
    "l5": "Detect vulnerabilities. Understand risks.",
    "l6": "Fix with confidence.",
    "l7": "Build with AI. Launch with confidence.",
}
for name, text in LINES.items():
    ph = k.tokenizer.phonemize(text, "en-gb")
    ph = ph.replace("mˈanɑː", "mɐnˈɑːʔɐ")       # MANA'A, as in Arabic
    ph = ph.replace("fˈastə", "fˈɑːstə")         # RP "faster"
    audio, sr = k.create(ph, voice="bm_george", speed=0.9, lang="en-gb", is_phonemes=True)
    sf.write(os.path.join(out, name + ".wav"), audio, sr)
    print(name, round(len(audio) / sr, 2), "s")
