"""App demonstration video from genuine screenshots of the live MANA'A site (8 Dec 2026).

Screens are shown in the order they were captured; waits are shortened. Output: 1920x1080, 30 fps, H.264, silent.
"""
import subprocess, glob, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1920, 1080, 30
F = sorted(glob.glob("/home/claude/subm/demo/frames/*.jpg"))
img = [Image.open(f).convert("RGB").crop((0, 0, 1440, 810)) for f in F]  # drop scrollbar and parked pointer
font = ImageFont.truetype("/root/.fonts/Inter-SemiBold.ttf", 30)
font_s = ImageFont.truetype("/root/.fonts/Inter-Regular.ttf", 22)
full = (0, 0, 1440, 810)
# (frame index, seconds, start rect, end rect, caption)
SEQ = [
    (0, 3.0, full, (40, 30, 1240, 705), "Open the live app"),
    (1, 2.4, full, (300, 60, 1180, 555), "Choose the controlled demo project"),
    (2, 1.4, full, (300, 60, 1300, 623), "Real engines scan the project"),
    (3, 1.4, (300, 60, 1300, 623), (330, 80, 1250, 597), "Real engines scan the project"),
    (4, 3.6, full, (320, 30, 1360, 615), "27 possible issues in 15 files, prioritised"),
    (5, 3.6, full, (320, 90, 1180, 574), "Evidence: file, line and CWE"),
    (6, 1.6, full, (320, 110, 1360, 695), "Ask MANA'A Intelligence, with consent"),
    (7, 1.0, (320, 110, 1360, 695), (320, 110, 1360, 695), "Ask MANA'A Intelligence, with consent"),
    (8, 4.4, (330, 20, 1340, 588), (330, 230, 1340, 798), "Live Google Gemini answer, grounded in this scan"),
    (9, 1.4, full, full, "Fix and verify"),
    (10, 3.0, full, (640, 60, 1360, 465), "Review the reviewed fix as a diff, then approve"),
    (11, 1.2, (640, 60, 1360, 465), (640, 60, 1360, 465), "Applied to an isolated copy, then rescanned"),
    (12, 3.6, full, (640, 60, 1360, 465), "Rescan and defensive test passed"),
    (13, 3.2, full, (440, 60, 1240, 510), "Security Passport, with honest limits"),
]
ease = lambda x: x * x * (3 - 2 * x)


def render(i, rect):
    x0, y0, x1, y1 = rect
    w = x1 - x0; h = w * 9 / 16; cy = (y0 + y1) / 2
    y0 = max(0, min(810 - h, cy - h / 2))
    return img[i].resize((W, H), Image.LANCZOS, box=(x0, y0, x0 + w, y0 + h))


def caption(fr, text, n, a):
    d = ImageDraw.Draw(fr, "RGBA")
    label = f"{n}  {text}"
    tw = d.textlength(label, font=font)
    x, y = 48, H - 104
    d.rounded_rectangle((x, y, x + tw + 48, y + 60), 14, fill=(7, 10, 18, int(225 * a)), outline=(139, 92, 246, int(200 * a)), width=2)
    d.text((x + 24, y + 12), label, font=font, fill=(248, 250, 252, int(255 * a)))
    note = "Recorded on the live site, 8 Dec 2026 · waits shortened"
    nw = d.textlength(note, font=font_s)
    d.rounded_rectangle((W - nw - 72, 32, W - 32, 76), 10, fill=(7, 10, 18, int(190 * a)))
    d.text((W - nw - 52, 41), note, font=font_s, fill=(167, 139, 250, int(255 * a)))
    return fr


out = "/home/claude/subm/demo/MANAA-App-Demo.mp4"
ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                       "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
step = 0; last_cap = None; prev = None
XF = int(0.35 * FPS)
for k, (i, sec, a, b, cap) in enumerate(SEQ):
    if cap != last_cap:
        step += 1; last_cap = cap
    n = int(sec * FPS)
    for f in range(n):
        u = ease(f / max(1, n - 1))
        r = tuple(a[j] + (b[j] - a[j]) * u for j in range(4))
        fr = render(i, r).filter(ImageFilter.UnsharpMask(1.0, 40, 2))
        if prev is not None and f < XF:  # crossfade from the previous shot
            fr = Image.blend(prev, fr, f / XF)
        fade = min(1, f / 8) if (k == 0 or SEQ[k - 1][4] != cap) else 1
        fr = caption(fr, cap, step, fade)
        if k == 0 and f < 12: fr = Image.blend(Image.new("RGB", (W, H), (7, 10, 18)), fr, f / 12)
        if k == len(SEQ) - 1 and f > n - 15: fr = Image.blend(fr, Image.new("RGB", (W, H), (7, 10, 18)), (f - (n - 15)) / 15)
        ff.stdin.write(fr.tobytes())
        last = fr
    prev = render(i, b).filter(ImageFilter.UnsharpMask(1.0, 40, 2))
ff.stdin.close(); ff.wait(); print("ok", out)
