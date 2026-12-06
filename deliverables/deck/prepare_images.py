"""Crop the app's navigation sidebar from the viewport captures (left in English, right in Arabic) for slides."""
from pathlib import Path

from PIL import Image

IMG = Path(__file__).resolve().parent / "img"
for src in sorted(IMG.glob("v2-*.png")):
    im = Image.open(src)
    box = (0, 0, 1184, im.height) if src.stem.endswith("-ar") else (256, 0, 1440, im.height)
    im.crop(box).save(IMG / ("c" + src.name[1:]))   # v2-x.png -> c2-x.png
    print("cropped", src.name)

# Focused crops for the four-up "The application" slide (boxes in the original 1440x900 capture coordinates).
FOCUS = {"v2-review-en.png": (300, 240, 1200, 576), "v2-remediation-verified-en.png": (670, 390, 1400, 750),
         "v2-select-policy-ar.png": (530, 60, 1135, 350), "v2-passport-en.png": (420, 130, 1290, 455)}
for name, box in FOCUS.items():
    Image.open(IMG / name).crop(box).save(IMG / ("k" + name[1:]))
    print("focused", name)
