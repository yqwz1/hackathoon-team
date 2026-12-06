"""Viewport screenshots of the real running application for the deck and video (no mock-ups).
Usage: python e2e/deck_shots.py http://127.0.0.1:8000 <out_dir>"""
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = sys.argv[1].rstrip("/")
OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
VIEW = {"width": 1440, "height": 900}


def ctx(b, lang):
    c = b.new_context(viewport=VIEW, device_scale_factor=1)
    c.add_init_script(f"try {{ if (!localStorage.getItem('manaa.lang')) localStorage.setItem('manaa.lang','{lang}') }} catch (e) {{}}")
    return c


with sync_playwright() as p:
    b = p.chromium.launch()
    c = ctx(b, "en"); pg = c.new_page()
    pg.goto(BASE + "/"); pg.wait_for_selector("[data-testid=scope-note]"); pg.wait_for_timeout(1800)
    pg.screenshot(path=str(OUT / "v2-landing-en.png"))
    pg.click("[data-testid=landing-demo]"); pg.wait_for_url(re.compile(r"/progress")); pg.wait_for_timeout(1200)
    pg.screenshot(path=str(OUT / "v2-progress-en.png"))
    pg.wait_for_url(re.compile(r"/scan/scan_\w+$"), timeout=300000); pg.wait_for_selector("text=Scanner status"); pg.wait_for_timeout(800)
    sid = pg.url.rsplit("/", 1)[1]
    pg.screenshot(path=str(OUT / "v2-dashboard-en.png"))
    pg.locator("[data-testid=coverage-breakdown]").scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / "v2-coverage-en.png"))
    pg.goto(f"{BASE}/scan/{sid}/findings?sev=critical"); pg.wait_for_selector("[data-testid=result-count]"); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT / "v2-findings-filtered-en.png"))
    det = pg.evaluate(f"""async () => (await (await fetch('/api/scans/{sid}', {{headers: {{'X-Session-Token': sessionStorage.getItem('manaa.session')}}}})).json())""")
    pol = next(f["id"] for f in det["findings"] if f.get("details", {}).get("command") == "SELECT")
    pg.goto(f"{BASE}/scan/{sid}/findings/{pol}"); pg.wait_for_selector("[data-testid=ex-detected]")
    pg.locator("text=What was detected").scroll_into_view_if_needed(); pg.mouse.wheel(0, -120); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT / "v2-select-policy-en.png"))
    pg.select_option("[data-testid=review-status]", "intended_behavior")
    pg.fill("[data-testid=review-note]", "products only holds public catalogue fields (name, price). Public read is intended.")
    pg.click("[data-testid=review-save]"); pg.wait_for_selector("text=Decision saved.")
    pg.locator("[data-testid=review-panel]").scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / "v2-review-en.png"))
    cors = next(f["id"] for f in det["findings"] if f["rule_id"] == "manaa.crypto.weak-hash-algorithm")
    pg.goto(f"{BASE}/scan/{sid}/remediation?f={cors}"); pg.wait_for_selector("text=Reviewed fix template")
    pg.get_by_role("button", name="Approve and apply to a copy").click(); pg.wait_for_selector("text=Result:", timeout=300000); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT / "v2-remediation-verified-en.png"))
    pg.goto(f"{BASE}/scan/{sid}/assistant"); pg.wait_for_selector("[data-testid=assistant-mode]")
    pg.get_by_role("textbox").fill("Explain F-999"); pg.keyboard.press("Enter"); pg.wait_for_selector("[data-testid=unknown-notice]")
    pg.get_by_role("textbox").fill("What should I fix first?"); pg.keyboard.press("Enter")
    expect(pg.locator("[data-testid=answer-mode]")).to_have_count(2); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT / "v2-assistant-en.png"))
    pg.goto(f"{BASE}/scan/{sid}/map?view=table"); pg.wait_for_selector("[data-testid=arch-table] tbody tr"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / "v2-architecture-table-en.png"))
    pg.goto(f"{BASE}/scan/{sid}/report"); pg.wait_for_selector("[data-testid=report-title]"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / "v2-passport-en.png"))
    pg.locator("[data-testid=report-reviews]").scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / "v2-passport-reviews-en.png"))
    pg.goto(f"{BASE}/methodology"); pg.wait_for_selector("[data-testid=evaluation]")
    pg.locator("[data-testid=evaluation]").scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / "v2-evaluation-en.png"))
    pg.evaluate("localStorage.setItem('manaa.lang','ar')")
    pg.goto(f"{BASE}/scan/{sid}"); pg.wait_for_selector("text=حالة محركات الفحص"); pg.wait_for_timeout(600)
    pg.screenshot(path=str(OUT / "v2-dashboard-ar.png"))
    pg.goto(f"{BASE}/scan/{sid}/findings/{pol}"); pg.wait_for_selector("[data-testid=ex-detected]")
    pg.locator("[data-testid=explanation]").scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    pg.screenshot(path=str(OUT / "v2-select-policy-ar.png"))
    pg.goto(BASE + "/"); pg.wait_for_selector("[data-testid=scope-note]"); pg.wait_for_timeout(1800)
    pg.screenshot(path=str(OUT / "v2-landing-ar.png"))
    c.close(); b.close()
print("ok", sorted(x.name for x in OUT.glob("v2-*.png")))
