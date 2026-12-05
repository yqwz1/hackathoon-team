import sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch()
    for label, kw in [("desktop", dict(viewport={"width": 1440, "height": 900})),
                      ("mobile-viewport-only", dict(viewport={"width": 390, "height": 844})),
                      ("mobile-ismobile", dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True))]:
        c = b.new_context(**kw); pg = c.new_page()
        log = []
        pg.on("response", lambda r: log.append(f"{r.status} {r.url[:100]}"))
        pg.on("framenavigated", lambda f: log.append(f"NAV {f.url[:100]}") if f == pg.main_frame else None)
        try:
            pg.goto(BASE + "/", timeout=60000, wait_until="domcontentloaded")
            pg.wait_for_timeout(6000)
            print(label, "url:", pg.url, "title:", pg.evaluate("document.title"), flush=True)
            print(label, "ua:", pg.evaluate("navigator.userAgent"), flush=True)
            print(label, "text:", pg.evaluate("document.body ? document.body.innerText.slice(0,400) : 'NO BODY'"), flush=True)
        except Exception as e:
            print(label, "ERROR", repr(e)[:300], flush=True)
        print(label, "log:", log[:25], flush=True)
        c.close()
