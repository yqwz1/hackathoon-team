"""Animated presentation video (NAMKKEN Day 5 task): the final deck turned into motion.

Follows the Day 5 guide's video prompt: every slide in order, 4 to 6.5 s per slide, nothing static
(slow camera push and drift, content entering line by line), varied 0.5 s transitions, sound effects
and no music. The slide with the app demo plays the real recording inside its frame, sped up to 12 s.
Output: 1920x1080, 30 fps, H.264 + AAC.
"""
import glob, subprocess, numpy as np, soundfile as sf
from PIL import Image, ImageFilter
from scipy.signal import butter, sosfilt

W, H, FPS = 1920, 1080, 30
ROOT = "/home/claude/subm/deckvid"
slides = [np.asarray(Image.open(f).convert("RGB").resize((W, H), Image.LANCZOS), dtype=np.float32) for f in sorted(glob.glob(ROOT + "/slides/*.png"))]
bg = np.asarray(Image.open("/home/claude/hackathoon-team/deliverables/deck/img/backdrop.png").convert("RGB").resize((W, H), Image.LANCZOS), dtype=np.float32)
N = len(slides)
DUR = [4.5] * N
DEMO_IDX = 8                       # slide 9
DUR[DEMO_IDX] = 13.0               # 12 s of app demo + entrance
DUR[0] = 5.0; DUR[-1] = 5.5
TR = 0.5                           # transition length (s)
VID = (324, 203, 1273, 716)        # video box on slide 9 at 1920x1080

# demo frames (sped up to 12 s)
demo = []
p = subprocess.run(["ffmpeg", "-v", "error", "-i", "/home/claude/subm/demo/MANAA-App-Demo.mp4", "-vf",
                    f"setpts=PTS*{12.0/34.8:.5f},fps={FPS},scale={VID[2]}:{VID[3]}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True)
raw = np.frombuffer(p.stdout, np.uint8).reshape(-1, VID[3], VID[2], 3)
demo = raw[: int(12 * FPS)]

# content bands: rows where the slide differs from the shared backdrop
def bands(sl):
    m = (np.abs(sl - bg).max(axis=2) > 28)
    rows = m.sum(axis=1) > 3
    out, y = [], 0
    while y < H:
        if rows[y]:
            y0 = y
            while y < H and (rows[y] or rows[min(H - 1, y + 18)]):
                y += 1
            out.append([y0, y])
        y += 1
    merged = []
    for b in out:
        if merged and b[0] - merged[-1][1] < 26:
            merged[-1][1] = b[1]
        else:
            merged.append(b)
    while len(merged) > 6:  # cap the number of entering lines
        gaps = [merged[i + 1][0] - merged[i][1] for i in range(len(merged) - 1)]
        i = int(np.argmin(gaps)); merged[i][1] = merged[i + 1][1]; del merged[i + 1]
    masks = []
    for y0, y1 in merged:
        mm = np.zeros((H, W), np.float32); mm[max(0, y0 - 6):min(H, y1 + 6)] = 1
        masks.append((y0, mm & 1 if False else mm))
    return merged, m.astype(np.float32)

BANDS = [bands(s) for s in slides]
ease = lambda x: x * x * (3 - 2 * x)
eout = lambda x: 1 - (1 - x) ** 3
rng = np.random.default_rng(3)
PART = rng.uniform(0, 1, (70, 4))  # floating particles: x, y, speed, phase
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)


def glow(t, k):
    cx = W * (0.75 + 0.08 * np.sin(t * 0.3 + k)); cy = H * (0.22 + 0.05 * np.cos(t * 0.25 + k))
    g1 = np.exp(-(((xx - cx) / 520) ** 2 + ((yy - cy) / 360) ** 2))
    g2 = np.exp(-(((xx - W * 0.1) / 480) ** 2 + ((yy - H * (0.9 + 0.04 * np.sin(t * 0.4))) / 300) ** 2))
    return g1[..., None] * np.array([139, 92, 246]) * 0.10 + g2[..., None] * np.array([34, 211, 238]) * 0.06


def affine(img, sc, dx, dy):
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    w2, h2 = W / sc, H / sc
    x0 = (W - w2) / 2 - dx / sc; y0 = (H - h2) / 2 - dy / sc
    x0 = min(max(0, x0), W - w2); y0 = min(max(0, y0), H - h2)
    return np.asarray(im.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + w2, y0 + h2)), dtype=np.float32)


def slide_frame(i, lt, t):
    """Slide i at local time lt (s): backdrop parallax, lines entering, camera push."""
    sl, (bs, cmask) = slides[i], BANDS[i]
    d = DUR[i]
    canvas = bg.copy()
    content_alpha = np.zeros((H, W), np.float32); content_shift = np.zeros((H, W), np.float32)
    out = canvas.copy()
    for j, (y0, y1) in enumerate(bs):
        st = 0.15 + j * 0.16
        k = eout(min(1, max(0, (lt - st) / 0.55)))
        if k <= 0: continue
        b0, b1 = max(0, y0 - 8), min(H, y1 + 8)
        off = int((1 - k) * 34)
        src = sl[b0:b1]
        hgt = b1 - b0
        feather = np.minimum(1, np.minimum(np.arange(hgt), hgt - 1 - np.arange(hgt)) / 6.0).astype(np.float32)
        m = np.repeat(feather[:, None], W, 1) * k
        sh = np.zeros_like(src); mh = np.zeros_like(m)
        if off < hgt:
            sh[off:] = src[: hgt - off]; mh[off:] = m[: hgt - off]
        out[b0:b1] = out[b0:b1] * (1 - mh[..., None]) + sh * mh[..., None]
    if i == DEMO_IDX and lt > 0.9:  # play the real recording in the frame
        f = demo[min(len(demo) - 1, int((lt - 0.9) * FPS))].astype(np.float32)
        x, y, w, h = VID
        out[y:y + h, x:x + w] = f
    # camera: slow push and drift; the demo slide pushes towards the video
    u = lt / d
    sc = 1.0 + 0.045 * ease(u) + (0.05 * ease(min(1, max(0, (lt - 1.2) / 3))) if i == DEMO_IDX else 0)
    dx = (-18 + 36 * u) * (1 if i % 2 else -1); dy = -8 + 16 * u
    out = affine(out, sc, dx, dy)
    out += glow(t, i)
    # particles
    for px, py, sp, ph in PART:
        X = int((px * W + t * 12 * sp) % W); Y = int((py * H - t * 18 * sp) % H)
        a = 0.35 + 0.35 * np.sin(t * 2 + ph * 9)
        out[max(0, Y - 1):Y + 2, max(0, X - 1):X + 2] += np.array([196, 181, 253]) * 0.35 * a
    return out


KINDS = ["whip", "zoom", "circle", "wipe2"]


def transition(a, b, k, kind):
    if kind == "whip":
        off = int(ease(k) * W)
        f = np.concatenate([a[:, off:], b[:, :off]], 1) if off else a
        im = Image.fromarray(np.clip(f, 0, 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(int(18 * np.sin(np.pi * k))))
        return np.asarray(im, np.float32)
    if kind == "zoom":
        if k < 0.5:
            return affine(a, 1 + 0.35 * ease(k * 2), 0, 0) * (1 - 0.6 * k * 2) + 0
        return affine(b, 1.25 - 0.25 * ease((k - 0.5) * 2), 0, 0) * (0.4 + 0.6 * ease((k - 0.5) * 2))
    if kind == "circle":
        r = ease(k) * np.hypot(W, H) * 0.6
        d = np.hypot(xx - W / 2, yy - H / 2)
        m = (d < r).astype(np.float32)[..., None]
        ring = ((np.abs(d - r) < 10).astype(np.float32))[..., None] * np.array([139, 92, 246])
        return a * (1 - m) + b * m + ring * (0 < k < 1)
    # two-colour wipe in identity colours
    p1 = ease(min(1, k / 0.6)) * (W + 400) - 200; p2 = ease(max(0, (k - 0.4) / 0.6)) * (W + 400) - 200
    f = a.copy(); f[:, : max(0, int(p1))] = np.array([139, 92, 246]); f[:, : max(0, int(p1) - 120)] = np.array([34, 211, 238])
    f[:, : max(0, int(p2))] = b[:, : max(0, int(p2))]
    return f


# timeline
starts = np.cumsum([0] + DUR[:-1])
TOTAL = float(sum(DUR))
nF = int(round(TOTAL * FPS))
# sound effects (no music): soft whoosh on each transition, light ticks as lines land
SR = 48000; A = np.zeros(int((TOTAL + 0.5) * SR))
def add(sig, t, g):
    i = int(t * SR); j = min(len(A), i + len(sig)); A[i:j] += sig[: j - i] * g
def whoosh(d, f0, f1, seed):
    n = int(d * SR); x = np.random.default_rng(seed).standard_normal(n)
    y = np.zeros(n); hop = 1024
    for s0 in range(0, n - 2 * hop, hop):
        fc = f0 * (f1 / f0) ** (s0 / n)
        sos = butter(2, [max(80, fc / 1.6), min(20000, fc * 1.6)], "band", fs=SR, output="sos")
        y[s0:s0 + 2 * hop] += sosfilt(sos, x[s0:s0 + 2 * hop]) * np.hanning(2 * hop)
    return y * np.sin(np.linspace(0, np.pi, n)) ** 2
def tick(f, d=0.05):
    n = int(d * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * f * tt) * np.exp(-tt / (d / 4))
for i in range(N):
    if i > 0:
        add(whoosh(0.7, 300, 5000, i), starts[i] - 0.35, 0.22)
    for j in range(len(BANDS[i][0])):
        add(tick(1800 + 220 * (j % 4)), starts[i] + 0.15 + j * 0.16 + 0.25, 0.05)
add(tick(1318.5, 0.6), starts[-1] + 0.4, 0.12); add(tick(1975.5, 0.7), starts[-1] + 0.52, 0.10)
A = A / max(1e-9, np.abs(A).max()) * 0.5
sf.write(ROOT + "/sfx.wav", np.stack([A, A], 1).astype(np.float32), SR)

out = ROOT + "/MANAA-Presentation-Video.mp4"
ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                       "-i", ROOT + "/sfx.wav", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
                       "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)

for fi in range(nF):
    t = fi / FPS
    i = int(np.searchsorted(starts, t, side="right") - 1)
    lt = t - starts[i]
    fr = slide_frame(i, lt, t)
    # transition into the next slide during the last TR seconds
    if i < N - 1 and lt > DUR[i] - TR:
        k = (lt - (DUR[i] - TR)) / TR
        nxt = slide_frame(i + 1, 0.0 + k * TR * 0.2, t)
        fr = transition(fr, nxt, k, KINDS[i % 4])
    if fi < 15: fr = fr * (fi / 15)
    if fi > nF - 20: fr = fr * ((nF - fi) / 20)
    ff.stdin.write(np.clip(fr, 0, 255).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait()
print("ok", out, TOTAL)
