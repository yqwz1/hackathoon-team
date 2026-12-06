"""Generate docs/17_UAT_REPORT.md from the recorded test results (nothing is typed in by hand).

Inputs: deliverables/uat-results-ci.json (browser UAT suite, production container in CI)
        deliverables/uat-backend-results.json (pytest -k uat, per-test outcome)
Usage:  python docs/build_uat_report.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UI = json.loads((ROOT / "deliverables" / "uat-results-ci.json").read_text())
BE = json.loads((ROOT / "deliverables" / "uat-backend-results.json").read_text())
ui = {r["id"]: r for r in UI["results"]}
be = BE["tests"]

ITEMS = [
    ("1", "Scan progress and automatic navigation",
     "After a demo scan completed, the progress page stayed on “Scanning” and the user had to open the results manually.",
     "Reproduced on the live site: polling stopped correctly on `completed` and `navigate()` was called, but React Router 7 runs "
     "navigations as a transition, so the old screen stays visible until the next page's lazily-loaded code (the 415 KB Dashboard "
     "bundle) has downloaded. On the 0.25 vCPU host behind Cloudflare that took many seconds, with no indication. Secondary risks: "
     "one failed or hung request stopped polling for good (no timeout, no retry), and double clicks could start two scans.",
     "Results bundle is prefetched when a scan starts; navigation happens immediately on completion; each status request has a "
     "15 s timeout and failures retry with exponential backoff (max 10 s) while showing the last real update; polling resumes on "
     "tab focus/online; last status is cached per scan so a refresh resumes; heading switches to “Scan complete — opening the "
     "results” with an always-available “Open results” link and a slow-navigation notice; lazy-load failures show a reload "
     "action; duplicate starts are blocked in the client and the server returns the already-running scan for the same demo. "
     "Elapsed time comes from the server clock; no percentage is shown.",
     ["UAT-01a", "UAT-01b", "UAT-01c", "UAT-01d", "UAT-01e"], ["test_uat01_"],
     "Behind the host's free-tier sleep, the very first request after 15 idle minutes still waits for the container to wake (60–90 s)."),
    ("2", "Security explanation accuracy",
     "The public product-read policy in the corrected demo was described as allowing unauthorised reading or modification.",
     "Explanations came from one generic text per category (`supabase-misconfiguration`), regardless of what the policy grants.",
     "A parser reads the full CREATE POLICY statement (command, roles, USING/WITH CHECK; PostgreSQL defaults ALL / PUBLIC). "
     "SELECT-only policies are explained as read-only, rated low, kept as “manual review required”, and ask a human whether the "
     "data is meant to be public; write policies state exactly which command is granted to whom. All rules now have their own "
     "explanation in English and Arabic with the same technical content.",
     ["UAT-02"], ["test_uat02_"], "Only SQL in the project is read; live database grants and column contents are not inspected."),
    ("3", "Finding-specific remediation",
     "Recommendations were generic and repetitive.",
     "Remediation text was the category's single “fix” sentence.",
     "Each finding now has: what was detected, why, the concrete evidence, impact supported by the evidence, specific remediation "
     "steps, verification steps and remaining limitations (EN/AR). Service-role exposure → remove from client, rotate, server-side "
     "secret, review permissions; public SELECT → decide intent, check columns, restrict only if needed.",
     ["UAT-03"], ["test_uat03_"], "Explanations are curated per rule; an unknown future rule falls back to its category text and says so."),
    ("4", "Product scope on the landing page",
     "The landing page suggested users could scan their own projects although uploads are disabled.",
     "The hero always showed “Start security scan” regardless of server configuration.",
     "Landing and start pages read `/api/config`. With uploads disabled: primary CTA “Try interactive demo” / “جرّب الفحص الأمني”, "
     "a note that the public version is a controlled demo with two bundled projects and that uploads are disabled for security. "
     "With uploads enabled the original CTAs return.",
     ["UAT-04", "UAT-04b"], ["test_uat04_05_"], "—"),
    ("5", "AI availability",
     "The assistant mode was not communicated.",
     "Only a small note on the assistant page, and nothing on the landing page.",
     "The server reports the assistant mode; landing and assistant pages show it (Arabic wording as suggested). Every answer is "
     "labelled rule-based, generative, or a finding-reference check. Anthropic integration and fallback unchanged.",
     ["UAT-05a", "UAT-05b", "UAT-05c"], ["test_uat05_"], "Generative mode needs the owner's API key; not activated (no purchase)."),
    ("6", "Invalid finding identifiers",
     "“اشرح F-999” returned a generic priority list.",
     "Unknown IDs were silently filtered out and the code fell through to the priority list.",
     "IDs are parsed in both languages (F-7, f-007, F‑999, Arabic-Indic digits), validated against the current session's scan; "
     "unknown IDs get a localised message with three real suggestions and are never linked or substituted; mixed questions answer "
     "the valid IDs and list the invalid ones. Same check before any generative call (which is then skipped).",
     ["UAT-06a", "UAT-06b", "UAT-06c"], ["test_uat06_"], "—"),
    ("7", "Arabic localisation",
     "Internal keys such as `eng.gitleaks+detect-secrets` and English text appeared in Arabic screens.",
     "Dynamic keys had no safe fallback; backend notes, architecture evidence and external scanner titles had no Arabic version.",
     "Safe lookup for dynamic keys (never shows a raw key); Arabic for coverage notes, architecture evidence/method, external "
     "secret and advisory titles (short technical identifiers kept); scanner rule messages shown labelled as original English. "
     "Automated check on 24 screen/language pairs for raw keys, page direction and runs of ≥6 English words in Arabic mode.",
     ["UAT-07", "UAT-14", "UAT-18"], ["test_uat07_"], "Original scanner rule messages and OSV advisory summaries are shown in English, labelled as such."),
    ("8", "File coverage transparency",
     "The report said 15 of 19 files were analysed but did not explain the rest.",
     "Coverage only counted language files and “unsupported”; config, dependency files and exclusions were not classified.",
     "Every discovered file gets one primary class (source, configuration, dependency, unsupported, excluded, skipped) with a "
     "reason, derived from the inventory and Semgrep's own list of scanned/errored paths; classes always add up to the total. "
     "Engine scopes are listed separately and their overlap is explained. Same component on dashboard and passport.",
     ["UAT-08"], ["test_uat08_"], "Gitleaks may apply its own built-in path allowlist inside the secret-scanner scope."),
    ("9", "Filtered result count",
     "Filters and search did not show how many results were visible.",
     "No count was rendered.",
     "“Showing X of Y findings” / “عرض X من أصل Y نتيجة” for severity, scanner, search, ID, review status, combinations and empty results, with a reset action.",
     ["UAT-09a", "UAT-09b", "UAT-09c"], [], "—"),
    ("10", "Filters in the URL",
     "Filters were lost on refresh and could not be navigated with back/forward.",
     "Filter state lived only in component memory.",
     "Severity, scanner, review status and a sanitised search (≤80 safe characters) live in the query string; invalid values are "
     "ignored with a notice; reset clears the URL. No code, secrets or session data are ever written to the URL.",
     ["UAT-10a", "UAT-10b", "UAT-10c"], [], "Links still require the same browser session to open a scan (by design)."),
    ("11", "Upload interface flicker",
     "Upload controls appeared briefly before the server configuration loaded.",
     "The page rendered upload controls while config was null.",
     "Explicit states: loading (skeleton), enabled, disabled, unavailable (after 3 retries → disabled, secure default). Upload "
     "controls render only after the server confirms uploads are enabled.",
     ["UAT-11a", "UAT-11b"], [], "—"),
    ("12", "Functional test statuses",
     "“0 functional tests passed” did not say whether tests had run.",
     "Only a passed count existed.",
     "Per finding and in totals: Not run / Passed / Failed / Not available, separate from the static re-check (Not re-checked / "
     "Still detected / No longer detected). Passed only when an executed test passed; uploads never get tests.",
     ["UAT-12"], ["test_uat12_"], "Defensive tests exist only for five reviewed rule/file pairs in the demo."),
    ("13", "Human-in-the-loop review",
     "No way to record that a finding (e.g. a public catalogue) is intended behaviour.",
     "Feature did not exist.",
     "Review statuses (confirmed issue, intended behaviour, false positive, accepted risk, requires further investigation) with a "
     "required explanation (≥10 characters), timestamps, edit history and reset. Stored beside the scanner evidence, labelled "
     "“Human review decision”, filterable, counted, and included in the Security Passport; session-scoped and deleted with the scan.",
     ["UAT-13"], ["test_uat13_"], "Decisions are anonymous (no accounts) and live only as long as the scan (retention period)."),
    ("14", "Security Passport clarity",
     "The passport could be read as a certification.",
     "Title and disclaimer were short and English-only.",
     "Title “Security Passport — Automated Security Assessment Report” / “جواز الأمان — تقرير فحص أمني آلي”, a four-point “what "
     "this report is” box and a fully translated disclaimer, on screen and in print.",
     ["UAT-14", "UAT-17"], ["test_uat14_"], "—"),
    ("15", "Accessible evaluation evidence",
     "The methodology page pointed to repository file paths.",
     "No in-app evidence.",
     "Sanitised evidence generated from the recorded runs (`eval/build_public_evidence.py`) is served at `/api/evaluation`, "
     "shown on the Methodology page (protocol, dataset scope, counts, precision/recall/F1, every FP/FN, limitations, versions, dates) "
     "with JSON and Markdown downloads. Original and held-out sets are kept separate.",
     ["UAT-15"], ["test_uat15_"], "Small synthetic benchmark — not a real-world accuracy estimate (stated on the page)."),
    ("16", "Architecture table view",
     "The graph was the only view.",
     "No accessible alternative.",
     "Graph/Table toggle (state in URL). The table uses the same nodes and edges: path, type, relationships, finding count (link "
     "to filtered findings), highest severity, confirmed/inferred counts; sortable, filterable, searchable.",
     ["UAT-16"], [], "—"),
    ("17", "Preserve working features (regressions)",
     "—", "—", "Regression checks for ID search, severity and scanner filters, map selection, diff preview and the passport; "
     "finding counts are produced by the scans, never hardcoded.",
     ["UAT-17", "UAT-00"], ["test_uat17_"], "—"),
]


def be_status(prefixes):
    rows = [(n, o) for n, o in be.items() if any(p in n for p in prefixes)]
    if not prefixes:
        return "—", True
    ok = rows and all(o == "passed" for _, o in rows)
    return f"{sum(o == 'passed' for _, o in rows)}/{len(rows)} passed", bool(ok)


out = ["# UAT feedback — implementation and acceptance report", "",
       f"Browser results: production Docker image in GitHub Actions (live Gitleaks and OSV), run at {UI['run_at']} against `{UI['base']}`. "
       f"Backend results: `pytest tests/test_uat.py` ({BE['source']}).", "",
       "Every “Actual” value below is copied from the recorded results; nothing was entered by hand.", ""]
summary = []
for num, title, problem, cause, fix, ui_ids, be_pref, limits in ITEMS:
    be_txt, be_ok = be_status(be_pref)
    ui_rows = [ui[i] for i in ui_ids if i in ui]
    ui_ok = len(ui_rows) == len(ui_ids) and all(r["pass"] for r in ui_rows)
    ok = be_ok and ui_ok
    summary.append(f"| {num} | {title} | {'PASS' if ok else 'FAIL'} | {', '.join(ui_ids)} | {be_txt} |")
    out += [f"## {num}. {title}", "", f"**Original problem.** {problem}", "", f"**Root cause.** {cause}", "",
            f"**Implemented solution.** {fix}", "", "| Test ID | Acceptance criterion | Expected | Actual | Result |", "|---|---|---|---|---|"]
    for r in ui_rows:
        out.append(f"| {r['id']} | {r['name']} | {r['expected']} | {r['actual'].replace('|', '/')} | {'PASS' if r['pass'] else 'FAIL'} |")
    if be_pref:
        out.append(f"| backend `{'`, `'.join(be_pref)}*` | API / unit acceptance tests | all pass | {be_txt} | {'PASS' if be_ok else 'FAIL'} |")
    out += ["", f"**Remaining limitations.** {limits}", ""]
out[6:6] = ["## Summary", "", "| # | Item | Status | Browser tests | Backend tests |", "|---|---|---|---|---|", *summary, ""]
(ROOT / "docs" / "17_UAT_REPORT.md").write_text("\n".join(out))
print("wrote docs/17_UAT_REPORT.md;", sum("PASS" in s for s in summary), "of", len(summary), "items pass")
