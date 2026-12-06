"""Browser user-acceptance regression suite for the UAT feedback items (EN/LTR, AR/RTL, desktop, mobile, slow network).

Usage: python e2e/test_uat.py http://127.0.0.1:8000 [results.json]
Writes one record per check: id, name, expected, actual, pass. Exit code 0 only if all pass.
Nothing is assumed: every 'actual' value is read from the running application.
"""
import json
import re
import sys
import time
from pathlib import Path

from playwright.sync_api import Route, expect, sync_playwright

BASE = sys.argv[1].rstrip("/")
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).resolve().parent.parent / "deliverables" / "uat-results.json"
SHOTS = Path(__file__).resolve().parent.parent / "deliverables" / "screenshots-uat"
SHOTS.mkdir(parents=True, exist_ok=True)
SCAN_MS = int(float(__import__("os").environ.get("E2E_SCAN_TIMEOUT_S", "120")) * 1000)
results: list[dict] = []
ENGLISH_IN_AR = r"""(() => { const out = []; const w = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode; const el = n.parentElement;
    if (!el || el.closest('code, pre, .font-mono, [lang=en], [dir=ltr], option, script, style')) continue;
    const m = n.textContent.match(/[A-Za-z][A-Za-z'’-]*(?:[ ,]+[A-Za-z][A-Za-z'’-]*){5,}/); if (m) out.push(m[0].slice(0, 60)); }
  return out; })()"""
RAW_KEY = r"(document.querySelector('main')?.innerText || '').match(/\b(eng|esd?|rsd?|rv|ft|sr|cov|ev|map|ex|rep|progress|find|common|landing|start|ai|rem|dash|detail|nav)\.[a-z][\w+.-]*/g)"


def rec(tid: str, name: str, expected, actual, ok: bool) -> None:
    results.append({"id": tid, "name": name, "expected": str(expected), "actual": str(actual), "pass": bool(ok)})
    print(("PASS " if ok else "FAIL ") + f"{tid} {name} — expected: {expected} · actual: {actual}", flush=True)


def safe(tid: str, name: str, fn) -> None:
    try:
        fn()
    except Exception as exc:  # a crashed check is a failed check, never a silent pass
        rec(tid, name, "check completes", f"error: {type(exc).__name__}: {str(exc).splitlines()[0][:160]}", False)


def new_ctx(browser, lang="en", mobile=False):
    kw = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True) if mobile \
        else dict(viewport={"width": 1440, "height": 900})
    ctx = browser.new_context(**kw)
    ctx.add_init_script(f"try {{ if (!localStorage.getItem('manaa.lang')) localStorage.setItem('manaa.lang', '{lang}') }} catch (e) {{}}")
    return ctx


def start_demo(page, demo="nakhla-market", landing=False):
    if landing:
        page.goto(BASE + "/")
        page.click("[data-testid=landing-demo]")
    else:
        page.goto(BASE + "/start")
        page.click(f"[data-testid=demo-{demo}]")
    page.wait_for_url(re.compile(r"/scan/scan_\w+/progress"))
    return page.url.split("/scan/")[1].split("/")[0]


def main() -> int:
    with sync_playwright() as p:
        b = p.chromium.launch()

        # ------------------------------------------------------------ UAT-01 progress & automatic navigation
        def uat01_normal():
            ctx = new_ctx(b); pg = ctx.new_page()
            t0 = time.time(); sid = start_demo(pg, landing=True)
            pg.wait_for_url(re.compile(rf"/scan/{sid}$"), timeout=SCAN_MS)
            pg.wait_for_selector("text=Scanner status")
            rec("UAT-01a", "auto-navigates to results after completion", "URL /scan/<id> with dashboard", f"{pg.url.split(BASE)[1]} in {time.time() - t0:.1f}s", True)
            ctx.close()
        safe("UAT-01a", "auto-navigation", uat01_normal)

        def uat01_slow_and_interrupted():
            ctx = new_ctx(b); pg = ctx.new_page()
            state = {"polls": 0}
            def handler(route: Route):
                if route.request.method == "GET" and re.search(r"/api/scans/scan_\w+$", route.request.url):
                    state["polls"] += 1
                    if state["polls"] in (2, 3, 4):          # network interruption
                        return route.abort("internetdisconnected")
                    time.sleep(1.5)                           # slow responses
                return route.continue_()
            pg.route("**/api/scans/**", handler)
            sid = start_demo(pg)
            pg.wait_for_selector("text=Connection interrupted", timeout=30000)
            shot = SHOTS / "uat01-progress-interrupted-en.png"; pg.screenshot(path=str(shot), full_page=True)
            pg.wait_for_url(re.compile(rf"/scan/{sid}$"), timeout=SCAN_MS)
            rec("UAT-01b", "recovers from slow + interrupted status requests", "retry notice shown, then auto-navigation",
                f"retry notice seen; navigated after {state['polls']} polls", True)
            ctx.close()
        safe("UAT-01b", "slow and interrupted network", uat01_slow_and_interrupted)

        def uat01_refresh():
            ctx = new_ctx(b); pg = ctx.new_page()
            pg.route("**/api/scans/**", lambda r: (time.sleep(0.8), r.continue_())[1])
            sid = start_demo(pg)
            pg.wait_for_timeout(1200)
            pg.reload()
            last = pg.locator("text=Last status update").count()
            pg.wait_for_url(re.compile(rf"/scan/{sid}$"), timeout=SCAN_MS)
            rec("UAT-01c", "progress survives a page refresh", "same scan continues and opens", f"resumed scan {sid}; last-update line shown={last > 0}", True)
            ctx.close()
        safe("UAT-01c", "refresh mid-scan", uat01_refresh)

        def uat01_failure():
            ctx = new_ctx(b); pg = ctx.new_page()
            def fail(route: Route):
                if route.request.method == "GET" and re.search(r"/api/scans/scan_\w+$", route.request.url):
                    resp = route.fetch(); body = resp.json(); body.update(status="failed", error="Scan failed (TimeoutExpired).")
                    return route.fulfill(response=resp, json=body)
                return route.continue_()
            pg.route("**/api/scans/**", fail)
            start_demo(pg, "nakhla-market-fixed")
            pg.wait_for_selector("text=The scan did not complete", timeout=30000)
            ok = pg.locator("text=Scan failed (TimeoutExpired).").count() == 1 and "/progress" in pg.url
            rec("UAT-01d", "scanner failure is shown, no navigation", "failure message, stays on progress", f"message={ok}, url={pg.url.split(BASE)[1]}", ok)
            ctx.close()
        safe("UAT-01d", "scan failure", uat01_failure)

        def uat01_duplicate():
            ctx = new_ctx(b); pg = ctx.new_page()
            posts = []
            pg.on("request", lambda r: posts.append(r.url) if r.method == "POST" and "/api/scans/demo/" in r.url else None)
            pg.goto(BASE + "/start")
            btn = pg.locator("[data-testid=demo-nakhla-market-fixed]")
            btn.wait_for(); btn.dblclick()
            pg.wait_for_url(re.compile(r"/progress"))
            n = pg.evaluate("""async () => { const t = sessionStorage.getItem('manaa.session');
                return (await (await fetch('/api/scans', {headers: {'X-Session-Token': t}})).json()).length }""")
            rec("UAT-01e", "double click starts one scan", "1 scan for the session", f"{n} scan(s), {len(posts)} POST(s)", n == 1)
            ctx.close()
        safe("UAT-01e", "duplicate submission", uat01_duplicate)

        # ------------------------------------------------------------ main session (original demo) for the remaining items
        ctx = new_ctx(b); pg = ctx.new_page()
        errors: list[str] = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        sid = start_demo(pg)
        pg.wait_for_url(re.compile(rf"/scan/{sid}$"), timeout=SCAN_MS)
        pg.wait_for_selector("text=Scanner status")
        detail = pg.evaluate(f"""async () => (await (await fetch('/api/scans/{sid}', {{headers: {{'X-Session-Token': sessionStorage.getItem('manaa.session')}}}})).json())""")
        total = len(detail["findings"])

        # UAT-02 / UAT-03 explanation sections
        def uat02():
            pol = next(f for f in detail["findings"] if f.get("details", {}).get("command") == "SELECT")
            pg.goto(f"{BASE}/scan/{sid}/findings/{pol['id']}")
            pg.wait_for_selector("[data-testid=ex-detected]")
            det, imp = pg.locator("[data-testid=ex-detected]").inner_text(), pg.locator("[data-testid=ex-impact]").inner_text()
            ok = "SELECT-only" in det and "does not grant INSERT, UPDATE or DELETE" in imp and pg.locator("[data-testid=ex-context]").count() == 1
            rec("UAT-02", "public SELECT policy explained as read-only, needs human decision", "read-only wording + context prompt", det[:90], ok)
            pg.screenshot(path=str(SHOTS / "uat02-select-policy-en.png"), full_page=True)
        safe("UAT-02", "SELECT policy explanation", uat02)

        def uat03():
            sr = next(f for f in detail["findings"] if f["rule_id"] == "manaa.supabase.service-role-in-client")
            pg.goto(f"{BASE}/scan/{sid}/findings/{sr['id']}")
            pg.wait_for_selector("[data-testid=ex-remediation]")
            steps = pg.locator("[data-testid=ex-remediation] li").all_inner_texts()
            headings = [h for h in ["What was detected", "Why it was detected", "Potential impact supported by the evidence",
                                    "Remediation for this finding", "How to verify the fix", "Remaining limitations"] if pg.get_by_role("heading", name=h, exact=True).count()]
            ok = len(headings) == 6 and any("rotate" in s for s in steps) and any("anon key" in s for s in steps)
            rec("UAT-03", "service-role finding has specific remediation and all sections", "6 sections; rotate + anon-key steps", f"{len(headings)} sections; {len(steps)} steps", ok)
        safe("UAT-03", "finding-specific remediation", uat03)

        # UAT-04 / UAT-05 scope and AI mode (EN + AR)
        def uat04_05():
            pg.goto(BASE + "/")
            pg.wait_for_selector("[data-testid=scope-note]")
            scope = pg.locator("[data-testid=scope-note]").inner_text()
            no_upload_cta = pg.get_by_role("link", name="Start security scan").count() == 0
            rec("UAT-04", "landing states controlled demo, no upload CTA", "demo CTA first; 'two bundled demonstration projects'; uploads disabled stated",
                f"no upload CTA={no_upload_cta}", "two bundled demonstration projects" in scope and "disabled" in scope and no_upload_cta)
            rec("UAT-05a", "landing shows actual assistant mode", "knowledge-base mode text (no API key)", pg.locator("[data-testid=ai-mode]").inner_text()[:80],
                "curated knowledge base" in pg.locator("[data-testid=ai-mode]").inner_text())
            pg.goto(f"{BASE}/scan/{sid}/assistant")
            pg.wait_for_selector("[data-testid=assistant-mode]")
            rec("UAT-05b", "assistant page shows actual mode", "knowledge-base banner", pg.locator("[data-testid=assistant-mode]").inner_text()[:80],
                "curated knowledge base" in pg.locator("[data-testid=assistant-mode]").inner_text())
        safe("UAT-04/05", "scope + assistant mode", uat04_05)

        # UAT-06 invalid IDs
        def uat06():
            pg.goto(f"{BASE}/scan/{sid}/assistant")
            pg.get_by_placeholder(re.compile("Ask a question")).fill("Explain F-999")
            pg.get_by_role("button", name="Ask").click()
            pg.wait_for_selector("[data-testid=unknown-notice]")
            n = pg.locator("[data-testid=unknown-notice]").inner_text()
            linked = pg.locator("[data-testid=unknown-notice] a", has_text="F-999").count()
            rec("UAT-06a", "EN: unknown F-999 reported, suggestions given, not linked", "does not exist + 3 suggestions", n.replace("\n", " ")[:120],
                "does not exist in the current scan" in n and "F-001" in n and linked == 0)
            pg.get_by_placeholder(re.compile("Ask a question")).fill("Explain F-001 and F-998")
            pg.get_by_role("button", name="Ask").click()
            expect(pg.locator("[data-testid=answer-mode]")).to_have_count(2, timeout=30000)
            last_mode = pg.locator("[data-testid=answer-mode]").last.inner_text()
            rec("UAT-06b", "mixed valid/invalid: valid explained + notice", "rule-based answer for F-001 + notice for F-998", last_mode,
                "Rule-based" in last_mode and pg.locator("[data-testid=unknown-notice]").count() == 2)
        safe("UAT-06", "invalid identifiers", uat06)

        # UAT-09 / UAT-10 counts and URL state
        def uat09_10():
            pg.goto(f"{BASE}/scan/{sid}/findings")
            pg.wait_for_selector("[data-testid=result-count]")
            c0 = pg.locator("[data-testid=result-count]").inner_text()
            pg.get_by_role("group", name="Severity").get_by_role("button", name="Critical").click()
            crit = sum(1 for f in detail["findings"] if f["severity"] == "critical")
            expect(pg.locator("[data-testid=result-count]")).to_have_text(f"Showing {crit} of {total} findings")
            c1 = pg.locator("[data-testid=result-count]").inner_text()
            rec("UAT-09a", "count updates for severity filter", f"Showing {crit} of {total} findings", c1, c1 == f"Showing {crit} of {total} findings" and c0 == f"Showing {total} of {total} findings")
            pg.locator("input[placeholder='Search by file, rule or ID']").fill("F-001")
            expect(pg.locator("[data-testid=result-count]")).to_have_text(re.compile(r"^Showing 1 of"))
            c2 = pg.locator("[data-testid=result-count]").inner_text()
            rec("UAT-09b", "combined filter (severity + ID search)", f"Showing 1 of {total} findings", c2, c2 == f"Showing 1 of {total} findings")
            url = pg.url
            pg.reload(); pg.wait_for_selector("[data-testid=result-count]")
            c3 = pg.locator("[data-testid=result-count]").inner_text()
            rec("UAT-10a", "filters restored after refresh", "same URL and count", f"{url.split('?')[1]} → {c3}", "sev=critical" in url and "q=F-001" in url and c3 == c2)
            pg.go_back()
            expect(pg.locator("[data-testid=result-count]")).to_have_text(re.compile(r"^Showing \d+ of"))
            pg.wait_for_timeout(300)
            c4 = pg.locator("[data-testid=result-count]").inner_text()
            rec("UAT-10b", "browser back restores previous filter state", f"Showing {total} of {total} findings", c4, c4 == f"Showing {total} of {total} findings")
            pg.goto(f"{BASE}/scan/{sid}/findings?sev=bogus&engine=x&review=nope")
            pg.wait_for_selector("[data-testid=result-count]")
            inv = pg.locator("text=were not recognised").count() == 1 and pg.locator("[data-testid=result-count]").inner_text() == f"Showing {total} of {total} findings"
            rec("UAT-10c", "invalid query parameters handled", "ignored with a notice", f"notice={inv}", inv)
            pg.goto(f"{BASE}/scan/{sid}/findings?q=zzzz-no-match")
            pg.wait_for_selector("text=No findings match these filters.")
            c5 = pg.locator("[data-testid=result-count]").inner_text()
            pg.locator("[data-testid=reset-filters]").click()
            rec("UAT-09c", "empty result shows 0 of total and reset works", f"Showing 0 of {total} findings → reset", f"{c5}; url after reset={pg.url.split(BASE)[1]}",
                c5 == f"Showing 0 of {total} findings" and "?" not in pg.url)
            for k in ("token", "session", "snippet"):
                assert k not in pg.url
        safe("UAT-09/10", "counts + URL state", uat09_10)

        # UAT-08 / UAT-12 dashboard coverage and test statuses
        def uat08_12():
            pg.goto(f"{BASE}/scan/{sid}")
            pg.wait_for_selector("[data-testid=coverage-breakdown]")
            parts = [int(pg.locator(f"[data-testid=cov-{c}]").inner_text()) for c in ["source", "configuration", "dependency", "unsupported", "excluded", "skipped"]]
            tot = pg.locator("[data-testid=cov-total]").inner_text()
            rec("UAT-08", "coverage classes reconcile on dashboard", f"sum = {detail['coverage']['discovered_total']}", f"{'+'.join(map(str, parts))} = {tot}",
                sum(parts) == int(tot) == detail["coverage"]["discovered_total"])
            ft = {k: pg.locator(f"[data-testid=ft-{k}]").inner_text() for k in ["not_run", "passed", "failed", "not_available"]}
            rec("UAT-12", "functional test states shown separately", "4 explicit states summing to findings", ft,
                sum(int(v) for v in ft.values()) == total)
            pg.screenshot(path=str(SHOTS / "uat08-dashboard-en.png"), full_page=True)
        safe("UAT-08/12", "coverage + test states", uat08_12)

        # UAT-16 architecture table
        def uat16():
            pg.goto(f"{BASE}/scan/{sid}/map")
            pg.click("[data-testid=view-table]")
            pg.wait_for_selector("[data-testid=arch-table] tbody tr")
            n = pg.locator("[data-testid=arch-table] tbody tr").count()
            pg.get_by_placeholder("Search components").fill("products")
            m = pg.locator("[data-testid=arch-table] tbody tr").count()
            link = pg.locator("[data-testid=arch-table] tbody a").first
            href = link.get_attribute("href") or ""
            link.click(); pg.wait_for_url(re.compile(r"/findings\?q="))
            rec("UAT-16", "table view: rows, search, link to findings", "rows > 0; search narrows; navigates to filtered findings",
                f"{n} rows → {m}; {href}", n > 0 and 0 < m < n and "view=table" not in pg.url)
            pg.goto(f"{BASE}/scan/{sid}/map?view=table"); pg.wait_for_selector("[data-testid=arch-table]")
            pg.screenshot(path=str(SHOTS / "uat16-architecture-table-en.png"), full_page=True)
        safe("UAT-16", "architecture table", uat16)

        # UAT-15 evaluation evidence
        def uat15():
            pg.goto(f"{BASE}/methodology")
            pg.wait_for_selector("[data-testid=evaluation]")
            vals = {k: pg.locator(f"[data-testid=ev-{k}]").inner_text() for k in ("precision", "recall", "f1", "fp", "fn")}
            dl = pg.evaluate("async () => (await fetch('/api/evaluation/evaluation.json')).status")
            rec("UAT-15", "evaluation evidence readable and downloadable", "96.8% / 90.9% / 93.8%, FP 1, FN 3, download 200", f"{vals}, download {dl}",
                vals == {"precision": "96.8%", "recall": "90.9%", "f1": "93.8%", "fp": "1", "fn": "3"} and dl == 200)
            pg.screenshot(path=str(SHOTS / "uat15-evaluation-en.png"), full_page=True)
        safe("UAT-15", "evaluation evidence", uat15)

        # UAT-17 regressions on preserved features
        def uat17():
            pg.goto(f"{BASE}/scan/{sid}/findings")
            pg.locator("input[placeholder='Search by file, rule or ID']").fill("F-003")
            expect(pg.locator("tbody tr")).to_have_count(1)
            a = pg.locator("tbody tr").count() == 1
            pg.goto(f"{BASE}/scan/{sid}/findings?engine=semgrep")
            pg.wait_for_selector("tbody tr")
            sem = sum(1 for f in detail["findings"] if f["engine"] == "semgrep")
            b_ = pg.locator("tbody tr").count() == sem
            pg.goto(f"{BASE}/scan/{sid}/map"); pg.wait_for_selector(".react-flow__node")
            pg.locator(".react-flow__node", has_text="products.js").first.click()
            c = pg.locator("aside >> text=src/server/routes/products.js").count() >= 1
            pg.goto(f"{BASE}/scan/{sid}/remediation?f=" + next(f["id"] for f in detail["findings"] if f["rule_id"] == "manaa.cors.wildcard-origin"))
            pg.wait_for_selector("text=Reviewed fix template")
            d_ = pg.locator("pre[aria-label='Code diff']").count() == 1
            pg.goto(f"{BASE}/scan/{sid}/report"); pg.wait_for_selector("[data-testid=report-title]")
            e = pg.locator("[data-testid=report-title]").inner_text() == "Security Passport: Automated Security Assessment Report"
            rec("UAT-17", "preserved: ID search, scanner filter, map selection, diff preview, passport", "all true",
                dict(id_search=a, scanner_filter=b_, map_select=c, diff=d_, passport=e), all([a, b_, c, d_, e]))
        safe("UAT-17", "regressions", uat17)

        # UAT-07 localisation: every screen, EN + AR, no raw keys, RTL
        def uat07():
            bad = []
            for lang in ("en", "ar"):
                pg.evaluate(f"localStorage.setItem('manaa.lang','{lang}')")
                for path in ["/", "/start", f"/scan/{sid}", f"/scan/{sid}/findings", f"/scan/{sid}/findings/F-001", f"/scan/{sid}/map",
                             f"/scan/{sid}/map?view=table", f"/scan/{sid}/assistant", f"/scan/{sid}/remediation?f=F-001", f"/scan/{sid}/report",
                             "/methodology", "/privacy"]:
                    pg.goto(BASE + path); pg.wait_for_timeout(700)
                    raw = pg.evaluate(RAW_KEY)
                    d = pg.evaluate("document.documentElement.dir")
                    eng = pg.evaluate(ENGLISH_IN_AR) if lang == "ar" else []
                    if raw or eng or d != ("rtl" if lang == "ar" else "ltr"):
                        bad.append(f"{lang}{path}:{raw or ''}:{eng[:3]}:{d}")
            rec("UAT-07", "no raw translation keys; correct direction on 24 screen/language pairs", "0 problems", bad or 0, not bad)
            pg.evaluate("localStorage.setItem('manaa.lang','ar')")
            pg.goto(f"{BASE}/scan/{sid}/report"); pg.wait_for_selector("[data-testid=report-title]")
            t = pg.locator("[data-testid=report-title]").inner_text()
            rec("UAT-14", "Arabic passport title", "جواز الأمان: تقرير فحص أمني آلي", t, t == "جواز الأمان: تقرير فحص أمني آلي")
            pg.screenshot(path=str(SHOTS / "uat14-passport-ar.png"), full_page=True)
            pg.goto(f"{BASE}/scan/{sid}/assistant"); pg.wait_for_selector("[data-testid=assistant-mode]")
            mode = pg.locator("[data-testid=assistant-mode]").inner_text()
            rec("UAT-05c", "Arabic assistant mode wording", "يذكر الوضع الفعلي: مساعد يعتمد على قاعدة معرفة، أو ذكاء اصطناعي توليدي مباشر", mode[:60],
                "قاعدة معرفة" in mode or "الذكاء الاصطناعي التوليدي المباشر مفعّل" in mode)
            pg.get_by_role("textbox").fill("اشرح F-999"); pg.keyboard.press("Enter")
            pg.wait_for_selector("[data-testid=unknown-notice]")
            n = pg.locator("[data-testid=unknown-notice]").inner_text()
            rec("UAT-06c", "Arabic: unknown F-999", "النتيجة F-999 غير موجودة في الفحص الحالي…", n.replace("\n", " ")[:90], "غير موجودة في الفحص الحالي" in n)
            pg.goto(BASE + "/"); pg.wait_for_selector("[data-testid=landing-demo]")
            cta = pg.locator("[data-testid=landing-demo]").inner_text()
            rec("UAT-04b", "Arabic primary CTA", "جرّب الفحص الأمني", cta, cta.strip() == "جرّب الفحص الأمني")
            pg.screenshot(path=str(SHOTS / "uat04-landing-ar.png"), full_page=True)
            pg.evaluate("localStorage.setItem('manaa.lang','en')")
        safe("UAT-07", "localisation", uat07)

        rec("UAT-00", "no JavaScript page errors in the main session", "0", len(errors), not errors)
        ctx.close()

        # ------------------------------------------------------------ UAT-13 human review on the corrected demo (public catalogue)
        def uat13():
            c2 = new_ctx(b); q = c2.new_page()
            fsid = start_demo(q, "nakhla-market-fixed")
            q.wait_for_url(re.compile(rf"/scan/{fsid}$"), timeout=SCAN_MS)
            q.goto(f"{BASE}/scan/{fsid}/findings/F-001"); q.wait_for_selector("[data-testid=review-panel]")
            q.select_option("[data-testid=review-status]", "intended_behavior")
            q.fill("[data-testid=review-note]", "short")
            q.click("[data-testid=review-save]")
            short_refused = q.locator("text=at least 10 characters").count() == 1
            q.fill("[data-testid=review-note]", "products only holds public catalogue fields (name, price); public read is intended.")
            q.click("[data-testid=review-save]"); q.wait_for_selector("text=Decision saved.")
            label = q.locator("[data-testid=review-panel]").inner_text()
            q.screenshot(path=str(SHOTS / "uat13-review-en.png"), full_page=True)
            q.goto(f"{BASE}/scan/{fsid}/findings?review=intended_behavior"); q.wait_for_selector("[data-testid=result-count]")
            cnt = q.locator("[data-testid=result-count]").inner_text()
            q.goto(f"{BASE}/scan/{fsid}/report"); q.wait_for_selector("[data-testid=report-reviews]")
            rep = q.locator("[data-testid=report-reviews]").inner_text()
            q.goto(f"{BASE}/scan/{fsid}/findings/F-001"); q.wait_for_selector("[data-testid=review-reset]")
            q.click("[data-testid=review-reset]"); q.wait_for_selector("text=Decision reset to pending review.")
            ok = short_refused and "Human review decision" in label and cnt.startswith("Showing 1 of") and "public catalogue" in rep
            rec("UAT-13", "review: explanation required, labelled human, filterable, in passport, resettable",
                "refuse short note; save; filter=1; in report; reset", dict(short_refused=short_refused, filter=cnt, in_report="public catalogue" in rep), ok)
            c2.close()
        safe("UAT-13", "human review", uat13)

        # ------------------------------------------------------------ UAT-11 config states / no upload flicker
        def uat11():
            c3 = new_ctx(b); q = c3.new_page()
            seen_file_input = []
            q.route("**/api/config", lambda r: (time.sleep(3), r.continue_())[1])
            q.goto(BASE + "/start")
            q.wait_for_selector("[data-testid=upload-loading]")
            for _ in range(12):
                seen_file_input.append(q.locator("input[type=file]").count()); q.wait_for_timeout(250)
            q.wait_for_selector("[data-testid=upload-disabled]")
            seen_file_input.append(q.locator("input[type=file]").count())
            rec("UAT-11a", "delayed config: skeleton, never upload controls", "0 file inputs at every sample", max(seen_file_input), max(seen_file_input) == 0)
            c3.close()
            c4 = new_ctx(b); q = c4.new_page()
            q.route("**/api/config", lambda r: r.abort("failed"))
            q.goto(BASE + "/start")
            q.wait_for_selector("text=uploads stay disabled for safety", timeout=20000)
            rec("UAT-11b", "config unavailable: secure disabled default", "disabled message, no file input",
                q.locator("input[type=file]").count(), q.locator("input[type=file]").count() == 0)
            c4.close()
        safe("UAT-11", "config states", uat11)

        # ------------------------------------------------------------ mobile
        def mobile():
            c5 = new_ctx(b, "ar", mobile=True); q = c5.new_page()
            msid = start_demo(q, landing=True)
            q.wait_for_url(re.compile(rf"/scan/{msid}$"), timeout=SCAN_MS)
            bad = []
            for path in [f"/scan/{msid}", f"/scan/{msid}/findings?sev=high", f"/scan/{msid}/findings/F-001", f"/scan/{msid}/map?view=table", f"/scan/{msid}/report", "/methodology"]:
                q.goto(BASE + path); q.wait_for_timeout(800)
                ov = q.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                if ov > 1: bad.append(f"{path}:{ov}px")
            q.goto(f"{BASE}/scan/{msid}/findings?sev=high"); q.wait_for_selector("[data-testid=result-count]")
            cnt = q.locator("[data-testid=result-count]").inner_text()
            q.screenshot(path=str(SHOTS / "uat-mobile-findings-ar.png"), full_page=True)
            rec("UAT-18", "mobile Arabic: no horizontal overflow, filtered count in Arabic", "0 overflowing screens; 'عرض … من أصل …'", f"{bad or 0}; {cnt}",
                not bad and cnt.startswith("عرض") and "من أصل" in cnt)
            c5.close()
        safe("UAT-18", "mobile", mobile)
        b.close()

    OUT.write_text(json.dumps({"base": BASE, "run_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "results": results}, ensure_ascii=False, indent=1))
    passed = sum(r["pass"] for r in results)
    print(f"\n{passed}/{len(results)} UAT checks passed")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
