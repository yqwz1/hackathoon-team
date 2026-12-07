"""Render film.html to video with Playwright + FFmpeg.

  python3 render.py stills OUT_DIR t1 t2 ...      # full-size JPEG stills for review
  python3 render.py scene OUT.mp4 START END       # frames [START, END) at 30 fps, H.264
"""
import asyncio, os, subprocess, sys, pathlib
from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
URL = (HERE / "film.html").as_uri()
FPS = 30


async def page_ready(p):
    b = await p.chromium.launch(args=["--disable-gpu-vsync", "--force-color-profile=srgb", "--allow-file-access-from-files"])
    pg = await b.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
    await pg.goto(URL)
    await pg.evaluate("window.ready")
    return b, pg


async def stills(out, times):
    os.makedirs(out, exist_ok=True)
    async with async_playwright() as p:
        b, pg = await page_ready(p)
        for t in times:
            await pg.evaluate(f"render({t})")
            await pg.screenshot(path=f"{out}/t{float(t):05.2f}.jpg", type="jpeg", quality=92)
        await b.close()


async def scene(out, f0, f1):
    tmp = out[:-4] + ".part.mp4"
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", "-r", str(FPS),
                           "-x264-params", "keyint=60:min-keyint=60", "-movflags", "+faststart", tmp], stdin=subprocess.PIPE)
    async with async_playwright() as p:
        b, pg = await page_ready(p)
        for f in range(f0, f1):
            await pg.evaluate(f"render({f / FPS})")
            ff.stdin.write(await pg.screenshot(type="jpeg", quality=92))
        await b.close()
    ff.stdin.close()
    if ff.wait() == 0:
        os.replace(tmp, out)
    else:
        sys.exit("ffmpeg failed")


if __name__ == "__main__":
    if sys.argv[1] == "stills":
        asyncio.run(stills(sys.argv[2], sys.argv[3:]))
    else:
        asyncio.run(scene(sys.argv[2], int(sys.argv[3]), int(sys.argv[4])))
