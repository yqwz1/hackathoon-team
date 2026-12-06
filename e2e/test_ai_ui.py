"""Browser checks for the generative-AI assistant UI. Run against a server whose Gemini endpoint is either the MOCK
(e2e/mock_gemini.py — results are reported as mocked) or the real API (production / CI with the secret).
Usage: python e2e/test_ai_ui.py <base_url> <results.json> [mock|live] [shots_dir]"""
import json
import re
import sys
import time
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE, OUT, KIND = sys.argv[1].rstrip("/"), Path(sys.argv[2]), (sys.argv[3] if len(sys.argv) > 3 else "mock")
SHOTS = Path(sys.argv[4]) if len(sys.argv) > 4 else None
res = []


def rec(i, name, ok, actual):
    res.append({"id": i, "name": name, "kind": KIND, "pass": bool(ok), "actual": str(actual)[:400]})
    print(("PASS " if ok else "FAIL ") + f"{i} [{KIND}] {name} — {str(actual)[:200]}", flush=True)


with sync_playwright() as p:
    b = p.chromium.launch()
    for lang in ("en", "ar"):
        c = b.new_context(viewport={"width": 1440, "height": 900})
        c.add_init_script(f"try {{ if (!localStorage.getItem('manaa.lang')) localStorage.setItem('manaa.lang','{lang}') }} catch (e) {{}}")
        pg = c.new_page()
        pg.goto(BASE + "/start"); pg.click("[data-testid=demo-nakhla-market]")
        pg.wait_for_url(re.compile(r"/scan/scan_\w+$"), timeout=300000)
        sid = pg.url.rsplit("/", 1)[1]
        pg.goto(f"{BASE}/scan/{sid}/assistant"); pg.wait_for_selector("[data-testid=ai-consent]")
        banner = pg.locator("[data-testid=assistant-mode]").inner_text()
        rec(f"AI-{lang}-01", "banner shows live provider and model", "Gemini" in banner and "gemini-" in banner, banner)
        sugg = pg.locator("[data-testid=suggestions] button").all_inner_texts()
        rec(f"AI-{lang}-02", "suggested questions reference real finding IDs", any(re.search(r"F-\d{3}", s) for s in sugg), sugg)
        # 1) without consent -> knowledge-based, labelled, nothing sent
        pg.locator("[data-testid=suggestions] button").first.click()
        expect(pg.locator("[data-testid=answer-mode]")).to_have_count(1, timeout=120000)
        m = pg.locator("[data-testid=answer-mode]").last
        rec(f"AI-{lang}-03", "no consent -> knowledge-based answer (not labelled AI)", m.get_attribute("data-mode") == "rule_based", m.inner_text())
        # 2) consent -> live answer with facts/risks/uncertainties
        pg.click("[data-testid=ai-consent-box]")
        q = "اشرح F-002 وما أثره على العمل" if lang == "ar" else "Explain F-002 and its business impact"
        pg.get_by_role("textbox").fill(q); pg.keyboard.press("Enter")
        expect(pg.locator("[data-testid=answer-mode]")).to_have_count(2, timeout=120000)
        m = pg.locator("[data-testid=answer-mode]").last
        live = m.get_attribute("data-mode") == "live"
        facts = pg.locator("[data-testid=ai-facts]").count()
        rec(f"AI-{lang}-04", "consent -> live generative answer with facts/risks/uncertainty", live and facts >= 1, m.inner_text())
        if SHOTS:
            pg.locator("[data-testid=answer-mode]").last.scroll_into_view_if_needed(); time.sleep(0.4)
            pg.screenshot(path=str(SHOTS / f"ai-live-{lang}.png"))
        # 3) invalid ID
        pg.get_by_role("textbox").fill("اشرح F-999" if lang == "ar" else "Explain F-999"); pg.keyboard.press("Enter")
        expect(pg.locator("[data-testid=answer-mode]")).to_have_count(3, timeout=60000)
        rec(f"AI-{lang}-05", "invalid ID -> reference check, no AI", pg.locator("[data-testid=answer-mode]").last.get_attribute("data-mode") == "validation",
            pg.locator("[data-testid=unknown-notice]").last.inner_text())
        # 4) follow-up
        pg.get_by_role("textbox").fill("كيف أتحقق من إصلاحها؟" if lang == "ar" else "How do I verify that fix?"); pg.keyboard.press("Enter")
        expect(pg.locator("[data-testid=answer-mode]")).to_have_count(4, timeout=120000)
        rec(f"AI-{lang}-06", "follow-up question answered", pg.locator("[data-testid=answer-mode]").last.get_attribute("data-mode") in ("live", "unavailable"),
            pg.locator("[data-testid=answer-mode]").last.inner_text())
        if KIND == "mock":
            pg.get_by_role("textbox").fill("MOCK429 what now?"); pg.keyboard.press("Enter")
            expect(pg.locator("[data-testid=answer-mode]")).to_have_count(5, timeout=60000)
            rec(f"AI-{lang}-07", "quota exhaustion -> 'temporarily unavailable' + knowledge answer",
                pg.locator("[data-testid=answer-mode]").last.get_attribute("data-mode") == "unavailable", pg.locator("[data-testid=answer-mode]").last.inner_text())
        raw = pg.evaluate("(document.querySelector('main')?.innerText || '').match(/\\b(ai|rv|ft|sr|cov|ev)\\.[a-z][\\w.]*/g)")
        rec(f"AI-{lang}-08", "no raw translation keys", not raw, raw)
        c.close()
    b.close()
OUT.write_text(json.dumps({"base": BASE, "kind": KIND, "run_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "results": res}, ensure_ascii=False, indent=1))
print(f"{sum(r['pass'] for r in res)}/{len(res)} AI UI checks passed ({KIND})")
sys.exit(0 if all(r["pass"] for r in res) else 1)
