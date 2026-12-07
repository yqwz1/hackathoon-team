"""End-to-end test of the primary user journey against a running MANA'A server (default http://127.0.0.1:8000).

Runs the real demo scan, opens every screen, applies a remediation, checks EN/LTR and AR/RTL, fails on
console errors, and saves desktop + mobile screenshots to deliverables/screenshots/.
Usage:  python3 e2e/test_e2e.py [base_url]
"""
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"
import os
SCAN_MS = int(os.environ.get("E2E_SCAN_TIMEOUT_S", "120")) * 1000
OUT = Path(__file__).resolve().parents[1] / "deliverables" / "screenshots"
OUT.mkdir(parents=True, exist_ok=True)
errors: list[str] = []
results: list[str] = []


def check(name, cond):
    results.append(("PASS " if cond else "FAIL ") + name)
    if not cond:
        print("FAIL", name)


def shot(page, name):
    page.wait_for_timeout(400)
    page.screenshot(path=str(OUT / f"{name}.png"), full_page=True)


with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="en-US", reduced_motion="no-preference")
    page = ctx.new_page()
    page.set_default_timeout(max(30_000, SCAN_MS // 2))
    page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

    page.goto(BASE + "/")
    expect(page.get_by_role("heading", level=1)).to_contain_text("security gaps")
    page.wait_for_timeout(2200)
    check("landing CTAs match server config (uploads off: demo first, no upload CTA)",
          page.get_by_role("button", name="Try interactive demo").is_visible()
          and page.get_by_role("link", name="Choose a demo project").is_visible()
          and page.get_by_role("link", name="Start security scan").count() == 0)
    check("landing states the public version is a controlled demo", page.locator("[data-testid=scope-note]").inner_text().count("two bundled demonstration projects") == 1)
    _ai_txt = page.locator("[data-testid=ai-mode]").inner_text()
    check("landing states the assistant mode", "curated knowledge base" in _ai_txt or ("Live generative AI" in _ai_txt and "gemini-" in _ai_txt))
    check("landing lists supported rules from API", page.locator("text=SQL query built from string concatenation").count() == 1)
    shot(page, "01-landing-desktop-en")

    page.get_by_role("link", name="Choose a demo project").click()
    expect(page.get_by_role("heading", name="Choose a demo project")).to_be_visible()
    page.wait_for_selector("[data-testid=demo-nakhla-market]")
    check("uploads disabled message shown by default", page.locator("[data-testid=upload-disabled]").count() == 1
          and page.locator("input[type=file]").count() == 0)
    shot(page, "02-start-desktop-en")

    page.click("[data-testid=demo-nakhla-market]")
    page.wait_for_url(re.compile(r"/scan/scan_\w+/progress"))
    page.wait_for_timeout(300)
    shot(page, "03-progress-desktop-en")
    page.wait_for_url(re.compile(r"/scan/scan_\w+$"), timeout=SCAN_MS)
    sid = page.url.rstrip("/").split("/")[-1]
    expect(page.get_by_role("heading", name="Scanner status")).to_be_visible()
    check("dashboard shows semgrep completed", page.locator("text=semgrep 1.").count() >= 1)
    check("dashboard shows OSV status honestly", page.locator("#eng-h ~ table").get_by_text("Dependency intelligence").count() == 1)
    check("plain-language summary for first-time users", page.locator("text=possible issues in").count() == 1)
    page.get_by_text("What do these labels mean?").click()
    check("status legend explains independent verification", page.locator("text=Uploaded code is never run").count() >= 1)
    shot(page, "04-dashboard-desktop-en")

    page.get_by_role("link", name="Findings", exact=True).click()
    page.wait_for_url(re.compile(r"/findings$"))
    page.wait_for_selector("input[placeholder='Search by file, rule or ID']")
    n_rows = page.locator("tbody tr").count()
    check(f"findings table has rows ({n_rows})", n_rows >= 10)
    page.get_by_placeholder("Search by file, rule or ID").fill("hash.js")
    try:
        expect(page.locator("tbody tr")).to_have_count(1, timeout=5000); ok_search = True
    except AssertionError:
        ok_search = False
    check("search filters", ok_search)
    page.get_by_placeholder("Search by file, rule or ID").fill("")
    shot(page, "05-findings-desktop-en")

    page.locator("tbody tr a", has_text="SQL query").first.click()
    expect(page.get_by_role("heading", name="Evidence", exact=True)).to_be_visible()
    check("finding detail shows CWE-89", page.locator("text=CWE-89").count() >= 1)
    check("SQL finding is not overclaimed as verified", page.locator("text=Independently verified").count() == 0)
    page.get_by_role("button", name="Technical").click()
    page.wait_for_timeout(300)
    shot(page, "06-finding-detail-desktop-en")

    page.get_by_role("link", name="Architecture map").click()
    page.wait_for_selector(".react-flow__node")
    page.locator(".react-flow__node", has_text="products.js").first.click()
    check("map selection shows findings", page.locator("aside >> text=SQL query").count() >= 1)
    shot(page, "07-architecture-map-desktop-en")

    page.get_by_role("link", name="MANA'A Intelligence").click()
    page.locator("[data-testid=suggestions] button").first.click()
    page.wait_for_selector("text=Rule-based answer")
    check("assistant labels rule-based mode", page.locator("text=not generative AI").count() >= 1)
    shot(page, "08-assistant-desktop-en")

    page.get_by_role("link", name="Fix & verify").click()
    page.locator("nav[aria-label=Findings] button", has_text="Weak hash").click()
    page.wait_for_selector("text=Reviewed fix template")
    shot(page, "09-remediation-proposal-desktop-en")
    page.get_by_role("button", name="Approve and apply to a copy").click()
    page.wait_for_selector("text=Result:", timeout=SCAN_MS)
    check("remediation functional test passed", page.locator("text=PASS: hashToken produces").count() == 1)
    check("manual follow-up shown after template fix", page.locator("text=Still to do by hand").count() == 1)
    shot(page, "10-remediation-verified-desktop-en")

    page.get_by_role("link", name="Security passport").click()
    expect(page.locator("[data-testid=report-title]")).to_have_text("Security Passport: Automated Security Assessment Report")
    check("passport disclaimer lists what it is not", "not a formal security certification" in page.locator("[data-testid=report-disclaimer]").inner_text())
    shot(page, "11-passport-desktop-en")
    page.emulate_media(media="print")
    page.pdf(path=str(OUT.parent / "sample-security-passport.pdf"), format="A4", print_background=True)
    page.emulate_media(media="screen")

    page.get_by_role("link", name="Methodology").click()
    shot(page, "12-methodology-desktop-en")
    page.get_by_role("link", name="Privacy").click()
    shot(page, "13-privacy-desktop-en")

    # Arabic / RTL
    page.locator("aside").get_by_role("button", name="العربية").click()
    check("html dir=rtl after switching to Arabic", page.evaluate("document.documentElement.dir") == "rtl")
    page.goto(f"{BASE}/scan/{sid}")
    expect(page.get_by_role("heading", name="حالة محركات الفحص")).to_be_visible()
    check("backend scanner messages shown in Arabic", page.locator("text=Gitleaks binary not installed").count() == 0)
    shot(page, "14-dashboard-desktop-ar")
    page.goto(f"{BASE}/scan/{sid}/findings")
    page.wait_for_selector("tbody tr")
    shot(page, "15-findings-desktop-ar")
    page.goto(f"{BASE}/scan/{sid}/remediation?f=F-001")
    page.wait_for_timeout(800)
    shot(page, "16-remediation-desktop-ar")
    page.goto(BASE + "/")
    page.wait_for_timeout(2000)
    check("landing heading in Arabic", "ثغرات" in page.get_by_role("heading", level=1).inner_text())
    shot(page, "17-landing-desktop-ar")

    # horizontal overflow check on every screen, both languages
    for lang in ("ar", "en"):
        page.evaluate(f"localStorage.setItem('manaa.lang','{lang}')")
        for path in ["/", "/start", f"/scan/{sid}", f"/scan/{sid}/findings", f"/scan/{sid}/report", "/methodology"]:
            page.goto(BASE + path)
            page.wait_for_timeout(500)
            ov = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            check(f"no horizontal overflow desktop {lang} {path}", ov <= 1)
            raw = page.evaluate(r"(document.querySelector('main')?.innerText || '').match(/\b(eng|esd?|rsd?|common)\.[a-z][\w+.-]*/g)")
            check(f"no untranslated keys {lang} {path} {raw or ''}", not raw)

    # Mobile
    m = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    mp = m.new_page()
    mp.set_default_timeout(max(30_000, SCAN_MS // 2))
    mp.on("console", lambda msg: errors.append(f"mobile {msg.type}: {msg.text}") if msg.type == "error" else None)
    mp.goto(BASE + "/")
    mp.evaluate("localStorage.setItem('manaa.lang','en')")
    mp.goto(BASE + "/")
    mp.wait_for_timeout(2200)
    shot(mp, "18-landing-mobile-en")
    try:
        mp.get_by_role("button", name="Try interactive demo").click(timeout=60_000)
    except Exception:
        print("DEBUG mobile url:", mp.url, "title:", mp.title())
        print("DEBUG mobile text:", mp.inner_text("body")[:1500])
        print("DEBUG console errors:", errors[-10:])
        raise
    mp.wait_for_url(re.compile(r"/scan/scan_\w+$"), timeout=SCAN_MS)
    msid = mp.url.rstrip("/").split("/")[-1]
    mp.wait_for_selector("text=Scanner status")
    shot(mp, "19-dashboard-mobile-en")
    mp.get_by_role("button", name="Menu").click()
    check("mobile menu opens", mp.locator("#mobile-nav").is_visible())
    mp.locator("#mobile-nav").get_by_role("link", name="Findings").click()
    mp.wait_for_selector("tbody tr")
    shot(mp, "20-findings-mobile-en")
    for path in ["/", "/start", f"/scan/{msid}", f"/scan/{msid}/findings", f"/scan/{msid}/remediation", f"/scan/{msid}/assistant", f"/scan/{msid}/report", "/privacy"]:
        mp.goto(BASE + path)
        mp.wait_for_timeout(600)
        ov = mp.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        check(f"no horizontal overflow mobile {path}", ov <= 1)
    mp.evaluate("localStorage.setItem('manaa.lang','ar')")
    mp.goto(f"{BASE}/scan/{msid}")
    mp.wait_for_selector("text=حالة محركات الفحص")
    shot(mp, "21-dashboard-mobile-ar")

    # keyboard: skip link is first focusable and visible on focus
    page.goto(BASE + "/start")
    page.wait_for_selector("a[href='#main']", state="attached")
    page.wait_for_selector("[data-testid=demo-nakhla-market]")
    page.keyboard.press("Tab")
    check("skip link focused first", page.evaluate("document.activeElement.getAttribute('href')") == "#main")
    browser.close()

errors = [e for e in errors if "favicon" not in e]
check(f"no console errors ({len(errors)})", not errors)
for e in errors[:20]:
    print("  console:", e[:300])
print("\n".join(results))
fails = [r for r in results if r.startswith("FAIL")]
print(f"\n{len(results) - len(fails)}/{len(results)} checks passed")
sys.exit(1 if fails else 0)
