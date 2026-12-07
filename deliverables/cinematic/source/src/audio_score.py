"""Original score and sound design for the MANA'A launch film.

Everything here is synthesised from sine waves and seeded noise, so the audio is
original to this film and free of third-party rights. Writes two 48 kHz stereo
stems: music.wav (pad, pulse, bass) and sfx.wav (riser, hits, UI, scan, chime, sting).
"""
import numpy as np
import soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt
import sys, os

SR = 48000
DUR = 30.0
N = int(SR * DUR)
T = np.arange(N) / SR
rng = np.random.default_rng(20261209)
OUT = sys.argv[1] if len(sys.argv) > 1 else "."


def st(x):  # mono -> stereo
    return np.stack([x, x], axis=1)


def place(buf, sig, t0, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if sig.ndim == 1:
        l = np.cos((pan + 1) * np.pi / 4)
        r = np.sin((pan + 1) * np.pi / 4)
        sig = np.stack([sig * l * 1.414, sig * r * 1.414], axis=1)
    j = min(N, i + len(sig))
    if j > i:
        buf[i:j] += sig[: j - i] * gain


def lp(x, fc, order=2):
    return sosfilt(butter(order, fc, "low", fs=SR, output="sos"), x, axis=0)


def hp(x, fc, order=2):
    return sosfilt(butter(order, fc, "high", fs=SR, output="sos"), x, axis=0)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x, axis=0)


def reverb(x, secs=2.6, decay=0.55, wet=0.35, seed=1):
    r = np.random.default_rng(seed)
    n = int(secs * SR)
    tt = np.arange(n) / SR
    ir = r.standard_normal((n, 2)) * np.exp(-tt / decay)[:, None]
    ir = lp(ir, 6500)
    ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))[:, None]
    ir /= np.sqrt((ir ** 2).sum(axis=0))
    if x.ndim == 1:
        x = st(x)
    y = np.stack([fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], axis=1)
    return x * (1 - wet) + y * wet * 2.2


def tv_filter(x, centre, q=4.0, hop=1024):
    """Time-varying band-pass on mono noise via overlap-add FFT."""
    win = np.hanning(hop * 2)
    y = np.zeros(len(x) + hop * 2)
    freqs = np.fft.rfftfreq(hop * 2, 1 / SR)
    for s in range(0, len(x) - hop * 2, hop):
        fc = centre[min(len(centre) - 1, s + hop)]
        bw = fc / q
        g = np.exp(-0.5 * ((freqs - fc) / bw) ** 2)
        seg = np.fft.irfft(np.fft.rfft(x[s : s + hop * 2] * win) * g)
        y[s : s + hop * 2] += seg
    return y[: len(x)]


def env_adsr(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na) ** 2
    e[-nr:] *= np.linspace(1, 0, nr) ** 1.5
    return e


# ------------------------------------------------------------------ music
music = np.zeros((N, 2))

# Harmony: opening D minor colour, tension cluster, then the reveal lifts
# through Bb and F to a bright D major (add9) for the brand statement.
CHORDS = [
    (0.0, 8.15, [73.42, 110.0, 174.61, 329.63], 0.9),
    (4.6, 8.0, [155.56, 233.08], 0.55),  # Eb / Bb tension cluster
    (8.0, 14.2, [58.27, 87.31, 146.83, 220.0, 261.63], 1.0),  # Bbmaj9
    (14.0, 19.2, [87.31, 130.81, 174.61, 220.0, 392.0], 0.95),  # Fadd9
    (19.0, 22.7, [98.0, 146.83, 174.61, 233.08, 293.66], 0.9),  # Gm9
    (22.5, 26.15, [110.0, 146.83, 164.81, 220.0, 329.63], 0.9),  # Asus4
    (26.0, 30.0, [73.42, 110.0, 185.0, 220.0, 329.63, 440.0], 1.05),  # Dmaj9
]


def pad_voice(f0, t0, t1, amp, cutoff_fn):
    i0, i1 = int(t0 * SR), min(N, int(t1 * SR))
    tt = T[i0:i1]
    out = np.zeros(i1 - i0)
    fc = cutoff_fn(tt)
    for det in (-0.07, 0.0, 0.065):
        f = f0 * (1 + det / 12)
        ph0 = rng.uniform(0, 2 * np.pi)
        for h in range(1, 11):
            fh = f * h
            if fh > 9000:
                break
            w = (1.0 / h) / (1 + (fh / fc) ** 4)
            out += w * np.sin(2 * np.pi * fh * tt + ph0 * h)
    e = env_adsr(len(out), min(1.2, (t1 - t0) * 0.4), 0.6)
    return out * e * amp / 3


def cutoff(tt):
    # dark at the open, opens with the reveal, brightest at the brand statement
    return np.interp(tt, [0, 4, 7.9, 8.0, 12, 17, 22, 26, 28, 30],
                     [350, 600, 900, 2600, 1800, 1500, 2200, 1700, 3200, 1400])


for t0, t1, notes, a in CHORDS:
    sig = sum(pad_voice(f, t0, t1, 1.0, cutoff) for f in notes)
    sig = sig / len(notes) * a
    # slow stereo movement
    i0 = int(t0 * SR)
    mov = 0.35 * np.sin(2 * np.pi * 0.11 * T[i0:i0 + len(sig)] + t0)
    l = sig * (0.75 + mov * 0.25)
    r = sig * (0.75 - mov * 0.25)
    music[i0:i0 + len(sig)] += np.stack([l, r], axis=1) * 0.42

# opening swell
music *= np.interp(T, [0, 1.6, 30], [0.0, 1.0, 1.0])[:, None]


def kick(level=1.0, f_hi=110, f_lo=44, dec=0.35):
    n = int(0.6 * SR)
    tt = np.arange(n) / SR
    f = f_lo + (f_hi - f_lo) * np.exp(-tt / 0.03)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-tt / dec) * level


def hat(level=1.0, dec=0.025, seed=0):
    n = int(0.12 * SR)
    tt = np.arange(n) / SR
    x = np.random.default_rng(seed).standard_normal(n)
    return hp(x, 7000, 4) * np.exp(-tt / dec) * level


beats = []
beats += [(t, 0.45) for t in np.arange(1.0, 4.0, 1.0)]
beats += [(t, 0.55 + 0.1 * k) for k, t in enumerate(np.arange(4.0, 7.6, 0.5))]
beats += [(t, 0.7) for t in np.arange(11.0, 17.0, 0.5)]
beats += [(t, 0.4) for t in np.arange(17.0, 22.0, 1.0)]
beats += [(t, 0.65) for t in np.arange(22.0, 26.0, 0.5)]
for t, lv in beats:
    place(music, kick(lv), t, 0.55)
hats = [t for t in np.arange(2.25, 4.0, 0.5)] + [t for t in np.arange(11.25, 17.0, 0.5)] \
     + [t for t in np.arange(22.25, 26.0, 0.5)]
for k, t in enumerate(hats):
    place(music, hat(1.0, seed=k), t, 0.10, pan=0.35 if k % 2 else -0.35)
# sixteenth shimmer hats in the technology scene
for k, t in enumerate(np.arange(11.0, 17.0, 0.125)):
    place(music, hat(0.5, 0.012, seed=100 + k), t, 0.045, pan=np.sin(k) * 0.6)


# plucked bass ostinato (eighths) in S4 and S6
def pluck(f, dur=0.24, level=1.0):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * h * tt) / h for h in range(1, 7))
    x = lp(x * np.exp(-tt / 0.11), 900)
    return x * level


def chord_root(t):
    root = 73.42
    for t0, t1, notes, _ in CHORDS:
        if t0 <= t < t1 and len(notes) > 2:
            root = notes[0] if notes[0] > 70 else notes[0] * 2
    return root


for k, t in enumerate(np.arange(11.0, 17.0, 0.25)):
    f = chord_root(t) * (2 if k % 4 == 2 else 1)
    place(music, pluck(f, level=0.5), t, 0.32)
for k, t in enumerate(np.arange(22.0, 26.0, 0.25)):
    f = chord_root(t) * (2 if k % 4 == 2 else 1)
    place(music, pluck(f, level=0.5), t, 0.30)

# sparse bell motif in S5 (the intelligence scene)
def bell(f, dec=1.4, level=1.0):
    n = int(2.5 * SR)
    tt = np.arange(n) / SR
    x = np.zeros(n)
    for ratio, a, d in ((1.0, 1.0, 1.0), (2.0, 0.35, 0.6), (3.01, 0.18, 0.35), (4.17, 0.08, 0.25)):
        x += a * np.sin(2 * np.pi * f * ratio * tt) * np.exp(-tt / (dec * d))
    x *= np.minimum(1, tt / 0.004)
    return x * level


for t, f, p in ((17.5, 587.33, -0.3), (18.5, 698.46, 0.3), (19.5, 880.0, -0.2), (20.5, 783.99, 0.25), (21.25, 698.46, 0.0)):
    place(music, bell(f, 1.2, 0.18), t, 1.0, pan=p)

music = reverb(music, 3.0, 0.7, 0.32, seed=3)
music *= np.interp(T, [0, 28.6, 30], [1, 1, 0])[:, None] ** 1.5

# ------------------------------------------------------------------ sfx
sfx = np.zeros((N, 2))

# S1: digital data shimmer as the code walls stream (filtered ticks)
for k, t in enumerate(np.sort(rng.uniform(0.3, 3.9, 46))):
    f = rng.uniform(2200, 5200)
    n = int(0.03 * SR)
    tt = np.arange(n) / SR
    tick = np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.006)
    place(sfx, tick, t, 0.05 * (0.5 + t / 4), pan=rng.uniform(-0.8, 0.8))

# whoosh into S2
def whoosh(dur, f0, f1, level, seed):
    n = int(dur * SR)
    x = np.random.default_rng(seed).standard_normal(n)
    c = np.geomspace(f0, f1, n)
    y = tv_filter(x, c, q=2.5)
    e = np.sin(np.linspace(0, np.pi, n)) ** 2
    return y * e * level


place(sfx, whoosh(0.7, 400, 4000, 0.9, 5), 3.55, 0.35)

# S2: alert blips on the red sweep, and a low dissonant throb
def blip(f, dur=0.09, level=1.0):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    return np.sin(2 * np.pi * f * tt) * np.exp(-tt / (dur / 3)) * np.minimum(1, tt / 0.002) * level


place(sfx, blip(880), 4.85, 0.22)
place(sfx, blip(659.25), 4.97, 0.22)
place(sfx, blip(880, level=0.7), 6.35, 0.16, pan=0.4)
place(sfx, blip(622.25, level=0.7), 6.47, 0.16, pan=0.4)

# Riser into the reveal (5.4 -> 8.0)
n = int(2.6 * SR)
x = rng.standard_normal(n)
c = np.geomspace(300, 9000, n)
riser = tv_filter(x, c, q=3) * np.linspace(0, 1, n) ** 2.4
tt = np.arange(n) / SR
sweep_f = np.geomspace(140, 1100, n)
riser += 0.25 * np.sin(2 * np.pi * np.cumsum(sweep_f) / SR) * np.linspace(0, 1, n) ** 3 * (0.6 + 0.4 * np.sin(2 * np.pi * np.geomspace(4, 22, n) * tt))
place(sfx, riser, 5.4, 0.55)

# reverse swell (reverb tail reversed) landing on 8.0
burst = np.zeros(int(1.6 * SR))
burst[:int(0.05 * SR)] = rng.standard_normal(int(0.05 * SR))
rev = reverb(burst, 1.5, 0.45, 1.0, seed=9)[::-1]
place(sfx, rev, 8.0 - len(rev) / SR, 0.35)


def impact(level=1.0, sub_f=(75, 30), dec=2.2, seed=11):
    n = int(3.5 * SR)
    tt = np.arange(n) / SR
    f = sub_f[1] + (sub_f[0] - sub_f[1]) * np.exp(-tt / 0.25)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / dec)
    nz = lp(np.random.default_rng(seed).standard_normal(n), 2500) * np.exp(-tt / 0.35)
    metal = sum(a * np.sin(2 * np.pi * 420 * r * tt) * np.exp(-tt / d)
                for r, a, d in ((1.0, 0.5, 1.6), (2.76, 0.35, 1.2), (5.40, 0.22, 0.9), (8.93, 0.12, 0.6)))
    x = sub * 1.0 + nz * 0.5 + metal * 0.12
    x *= np.minimum(1, tt / 0.003)
    return reverb(x, 3.0, 0.9, 0.4, seed=seed) * level


place(sfx, impact(1.0), 8.0, 0.75)

# S3: node ignition ticks as the network lights (3 -> 2 -> 1)
for t, f in ((8.55, 1567.98), (8.65, 1760.0), (8.75, 1975.53), (8.95, 2349.32), (9.05, 2637.02), (9.3, 2959.96)):
    place(sfx, bell(f, 0.35, 0.10), t, 1.0, pan=rng.uniform(-0.5, 0.5))

# S4: shot-change whooshes, scan sweep, UI ticks on each word
for t, s in ((10.85, 21), (12.65, 22), (14.45, 23)):
    place(sfx, whoosh(0.5, 600, 6000, 0.8, s), t, 0.28)
n = int(1.7 * SR)
scan_c = 1200 + 900 * np.sin(np.linspace(0, 3 * np.pi, n))
scan = tv_filter(rng.standard_normal(n), scan_c, q=8) * env_adsr(n, 0.2, 0.4)
place(sfx, scan, 11.05, 0.20)
for t in (11.3, 13.0, 14.8):
    place(sfx, blip(2093.0, 0.05), t, 0.14)
    place(sfx, blip(3135.96, 0.05), t + 0.045, 0.09)
# soft data ticks as the dashboard numbers land
for k, t in enumerate(np.arange(13.1, 13.7, 0.075)):
    place(sfx, blip(2600 + 120 * k, 0.03), t, 0.05, pan=-0.3 + 0.08 * k)

# S5: gentle whoosh in, typing-like ticks as the answer is scanned
place(sfx, whoosh(0.8, 300, 3000, 0.7, 31), 16.6, 0.22)
for k, t in enumerate(np.sort(rng.uniform(17.3, 18.4, 14))):
    place(sfx, blip(rng.uniform(3000, 4200), 0.02), t, 0.035, pan=rng.uniform(-0.4, 0.4))

# S6: diff tick, then the verification chime on "Functional test passed"
place(sfx, whoosh(0.6, 500, 5000, 0.8, 41), 21.7, 0.25)
place(sfx, blip(1174.66, 0.06), 22.7, 0.12)
place(sfx, whoosh(0.5, 700, 6000, 0.8, 42), 23.35, 0.22)
chime = np.zeros((int(2.6 * SR), 2))
place_c = lambda sig, dt, g: chime.__setitem__(slice(int(dt * SR), int(dt * SR) + len(sig)),
                                                chime[int(dt * SR):int(dt * SR) + len(sig)] + st(sig[: len(chime) - int(dt * SR)]) * g)
place_c(bell(1318.51, 1.1, 1.0), 0.0, 0.22)
place_c(bell(1975.53, 1.3, 1.0), 0.11, 0.18)
place(sfx, reverb(chime, 2.0, 0.6, 0.35, seed=44), 24.25, 1.0)

# S7: brand sting
place(sfx, rev * 0.9, 26.0 - len(rev) / SR, 0.3)
place(sfx, impact(0.8, (68, 32), 2.6, seed=51), 26.0, 0.7)
for k, f in enumerate((1174.66, 1479.98, 1760.0, 2217.46)):
    place(sfx, bell(f, 1.8, 0.13), 26.05 + k * 0.09, 1.0, pan=-0.45 + 0.3 * k)
# final logo shimmer and signature at the lock-up
shim_n = int(2.0 * SR)
sh = tv_filter(rng.standard_normal(shim_n), np.geomspace(3000, 9000, shim_n), q=6) * env_adsr(shim_n, 0.8, 1.0)
place(sfx, sh, 27.0, 0.12)
for k, f in enumerate((587.33, 880.0, 1174.66)):
    place(sfx, bell(f, 1.6, 0.16), 28.4 + k * 0.12, 1.0, pan=(k - 1) * 0.35)

sfx = hp(sfx, 25)
sfx *= np.interp(T, [0, 29.0, 30], [1, 1, 0])[:, None] ** 1.5


def norm(x, peak_db):
    return x / np.abs(x).max() * 10 ** (peak_db / 20)


sf.write(os.path.join(OUT, "music.wav"), norm(music, -6.0).astype(np.float32), SR, subtype="FLOAT")
sf.write(os.path.join(OUT, "sfx.wav"), norm(sfx, -4.0).astype(np.float32), SR, subtype="FLOAT")
print("ok")
