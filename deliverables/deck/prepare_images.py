"""Crop the app's navigation sidebar from the viewport captures (left in English, right in Arabic) for slides."""
from pathlib import Path

from PIL import Image

IMG = Path(__file__).resolve().parent / "img"
for src in sorted(IMG.glob("v2-*.png")):
    im = Image.open(src)
    box = (0, 0, 1184, im.height) if src.stem.endswith("-ar") else (256, 0, 1440, im.height)
    im.crop(box).save(IMG / ("c" + src.name[1:]))   # v2-x.png -> c2-x.png
    print("cropped", src.name)
