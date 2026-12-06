"""Builds deliverables/video/manaa-30s.mp4 (1280x720, 30 fps, exactly 30 s, no audio).

Footage = real screenshots of the running app (deliverables/screenshots, produced by e2e/test_e2e.py).
Title cards and caption overlays are rendered as HTML in headless Chromium (correct Arabic shaping,
self-hosted IBM Plex fonts), then composited with PIL and encoded with ffmpeg (H.264, -preset veryfast).
No third-party media. Usage: python3 deliverables/video/build_video.py
"""
import json
import subprocess
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SHOTS = ROOT / "deliverables" / "deck" / "img"   # viewport captures of the real app (e2e/deck_shots.py)
OUT = Path(__file__).resolve().parent
TMP = OUT / "frames"
TMP.mkdir(exist_ok=True)
W, H, FPS = 1280, 720, 30
FONTS = ROOT / "frontend" / "node_modules" / "@fontsource"
LOGO = (ROOT / "frontend" / "public" / "favicon.svg").read_text()
R = json.loads((ROOT / "eval" / "results" / "heldout-revised-rules" / "results.json").read_text())

CSS = f"""
@font-face {{ font-family: Plex; src: url('{(FONTS / 'ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2').as_uri()}'); font-weight: 600; unicode-range: U+0600-06FF, U+FB50-FEFF; }}
@font-face {{ font-family: Plex; src: url('{(FONTS / 'ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-600-normal.woff2').as_uri()}'); font-weight: 600; }}
@font-face {{ font-family: Plex; src: url('{(FONTS / 'ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-400-normal.woff2').as_uri()}'); font-weight: 400; }}
@font-face {{ font-family: Plex; src: url('{(FONTS / 'ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2').as_uri()}'); font-weight: 400; unicode-range: U+0600-06FF, U+FB50-FEFF; }}
html, body {{ margin: 0; width: {W}px; height: {H}px; font-family: Plex, sans-serif; color: #F1F5F9; }}
.card {{ background: #080F1C; width: 100%; height: 100%; box-sizing: border-box; padding: 0 110px; display: flex; flex-direction: column; justify-content: center; }}
h1 {{ font-size: 62px; line-height: 1.12; margin: 0; font-weight: 600; letter-spacing: -0.5px; }}
p {{ font-size: 30px; line-height: 1.4; color: #94A3B8; margin: 22px 0 0; max-width: 1000px; }}
.em {{ color: #31D9AD; }} .src {{ font-size: 18px; color: #64748B; margin-top: 30px; }}
.cap {{ position: absolute; left: 0; right: 0; bottom: 0; padding: 26px 56px 30px; background: linear-gradient(transparent, rgba(8,15,28,.94) 34%); }}
.cap b {{ display: block; font-size: 38px; font-weight: 600; }} .cap span {{ display: block; font-size: 24px; color: #31D9AD; margin-top: 6px; }}
.stat {{ display: flex; gap: 80px; margin-top: 34px; }} .stat div {{ font-size: 76px; font-weight: 600; color: #31D9AD; line-height: 1; }}
.stat small {{ display: block; font-size: 22px; color: #94A3B8; margin-top: 10px; font-weight: 400; }}
.logo svg {{ width: 120px; height: 120px; }}
"""


def page(body: str, transparent=False) -> str:
    bg = "background: transparent;" if transparent else ""
    return f"<!doctype html><html><head><meta charset='utf-8'><style>{CSS} body {{{bg}}}</style></head><body>{body}</body></html>"


CARDS = {
    "problem1": page("<div class='card'><h1>AI writes code fast.</h1></div>"),
    "problem2": page("<div class='card'><h1>AI writes code fast.</h1><p>About <span class='em'>4 in 10</span> AI coding tasks still produce vulnerable code.</p>"
                     "<div class='src'>Veracode GenAI Code Security Report, October 2026 update (38%)</div></div>"),
    "intro": page(f"<div class='card'><div class='logo'>{LOGO}</div><h1 style='margin-top:26px'>MANA'A <span class='em'>مناعة</span></h1>"
                  "<p>Evidence-based security for AI-built apps — in English and Arabic.</p></div>"),
    "results": page("<div class='card'><h1>Measured, not promised.</h1><div class='stat'>"
                    f"<div>{R['code_rules']['precision']*100:.1f}%<small>precision</small></div>"
                    f"<div>{R['code_rules']['recall']*100:.1f}%<small>recall</small></div>"
                    f"<div>{R['remediation']['not_detected_after_fix']}/{R['remediation']['attempted']}<small>fixes cleared on rescan</small></div></div>"
                    f"<div class='src'>Held-out synthetic set: {R['dataset']['expected_code_positives']} labelled cases, {R['dataset']['fixture_files']} files. Not a real-world accuracy claim.</div></div>"),
    "outro": page(f"<div class='card' style='align-items:center;text-align:center'><div class='logo'>{LOGO}</div>"
                  "<h1 style='margin-top:28px'>Build with AI. Launch with Confidence.</h1>"
                  "<p style='color:#31D9AD;font-size:40px' dir='rtl'>ابنِ بالذكاء، وأطلق بثقة.</p></div>"),
}
CAPS = {
    "cap_demo": ("Public version: a controlled interactive demo", "Two bundled projects · external uploads disabled for security"),
    "cap_scan": ("Real engines: Semgrep · Gitleaks · OSV", "Nothing pre-recorded — then it opens the results on its own"),
    "cap_dash": ("Counts, coverage and engine status", "No fake security score"),
    "cap_find": ("Explanations follow the exact evidence", "A public SELECT policy is read-only — not called a write risk"),
    "cap_review": ("Human review where context decides", "Decision + reason, labelled human — scanner evidence unchanged"),
    "cap_ai": ("Live generative AI: Google Gemini, grounded in this scan", "Evidence, risks and unknowns kept apart; invented IDs rejected"),
    "cap_ver": ("Functional test passed — and what is still to do", "Honest levels: suggested · no longer detected · test passed"),
    "cap_ar": ("Full Arabic, right-to-left", "واجهة عربية كاملة"),
}


def render_assets():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": W, "height": H})
        for name, html in CARDS.items():
            pg.set_content(html)
            pg.wait_for_timeout(250)
            pg.screenshot(path=str(TMP / f"{name}.png"))
        for name, (t, s) in CAPS.items():
            pg.set_content(page(f"<div class='cap'><b>{t}</b><span>{s}</span></div>", transparent=True))
            pg.wait_for_timeout(150)
            pg.screenshot(path=str(TMP / f"{name}.png"), omit_background=True)
        b.close()


def shot_frame(name: str, crop_h: int, t: float, x0=0, y0=0) -> Image.Image:
    """Screenshot region scaled to 1280 wide with a slow zoom (1.00 -> 1.06) over the scene."""
    im = Image.open(SHOTS / f"{name}.png").convert("RGB")
    im = im.crop((x0, y0, min(im.width, x0 + int(crop_h * 16 / 9)), min(im.height, y0 + crop_h)))
    z = 1.0 + 0.06 * t
    cw, ch = im.width / z, im.height / z
    left, top = (im.width - cw) / 2, (im.height - ch) * 0.2
    return im.crop((int(left), int(top), int(left + cw), int(top + ch))).resize((W, H), Image.LANCZOS)


def main():
    render_assets()
    card = {k: Image.open(TMP / f"{k}.png").convert("RGB") for k in CARDS}
    cap = {k: Image.open(TMP / f"{k}.png").convert("RGBA") for k in CAPS}
    # (seconds, frame function) — totals exactly 30 s
    scenes = [
        (1.6, lambda t: card["problem1"]),
        (2.4, lambda t: card["problem2"]),
        (1.6, lambda t: card["intro"]),
        (2.4, lambda t: (shot_frame("v2-landing-en", 666, t, 256), "cap_demo")),
        (1.8, lambda t: (shot_frame("v2-progress-en", 666, t, 256), "cap_scan")),
        (2.0, lambda t: (shot_frame("v2-dashboard-en", 666, t, 256), "cap_dash")),
        (3.0, lambda t: (shot_frame("v2-select-policy-en", 666, t, 256), "cap_find")),
        (3.0, lambda t: (shot_frame("v2-review-en", 666, t, 256), "cap_review")),
        (2.8, lambda t: (shot_frame("v3-ai-live-en", 620, t, 300), "cap_ai")),
        (2.8, lambda t: (shot_frame("v2-remediation-verified-en", 666, t, 256, 150), "cap_ver")),
        (2.2, lambda t: card["results"]),
        (1.6, lambda t: (shot_frame("v2-select-policy-ar", 666, t, 0), "cap_ar")),
        (2.8, lambda t: card["outro"]),
    ]
    assert abs(sum(d for d, _ in scenes) - 30.0) < 1e-6
    enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                            "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                            str(OUT / "manaa-30s.mp4")], stdin=subprocess.PIPE)
    prev_last = None
    XF = 8  # crossfade frames
    for dur, fn in scenes:
        n = round(dur * FPS)
        for i in range(n):
            r = fn(i / max(n - 1, 1))
            if isinstance(r, tuple):
                base, c = r
                base = base.copy()
                alpha = min(1.0, i / 10)
                ov = cap[c].copy()
                ov.putalpha(ov.getchannel("A").point(lambda a: int(a * alpha)))
                base.paste(ov, (0, 0), ov)
                fr = base
            else:
                fr = r
            if prev_last is not None and i < XF:
                fr = Image.blend(prev_last, fr, (i + 1) / (XF + 1))
            enc.stdin.write(fr.tobytes())
            last = fr
        prev_last = last
    enc.stdin.close()
    enc.wait()
    print("wrote", OUT / "manaa-30s.mp4")


if __name__ == "__main__":
    main()
