"""User-acceptance regression tests (backend / API) for the 16 UAT feedback items.
Test IDs (UAT-xx) are referenced in docs/17_UAT_REPORT.md. Browser-level checks live in e2e/test_uat.py."""
import re

import pytest

from conftest import new_session, wait_scan

from app.ai import check_refs, find_refs, rule_based_answer, unknown_message
from app.explain import explain
from app.models import Finding, Severity
from app.scanners.sql_policy import parse_policy


@pytest.fixture(scope="module")
def fixed_scan(client):
    h = new_session(client)
    sid = client.post("/api/scans/demo/nakhla-market-fixed", headers=h).json()["id"]
    return h, wait_scan(client, sid, h)


# ---------------------------------------------------------------- UAT-01 progress / duplicate submission
def test_uat01_duplicate_demo_start_reuses_running_scan(client):
    h = new_session(client)
    a = client.post("/api/scans/demo/nakhla-market-fixed", headers=h).json()
    b = client.post("/api/scans/demo/nakhla-market-fixed", headers=h).json()
    if a["status"] in ("queued", "running"):          # second click while running joins the same scan
        assert b["id"] == a["id"] and b.get("reused") is True
    wait_scan(client, a["id"], h)


def test_uat01_status_exposes_server_time_for_real_elapsed(client):
    h = new_session(client)
    d = client.post("/api/scans/demo/nakhla-market-fixed", headers=h).json()
    s = client.get(f"/api/scans/{d['id']}", headers=h).json()
    assert s["server_time"] and s["created_at"] and "stage" in s
    wait_scan(client, d["id"], h)


# ---------------------------------------------------------------- UAT-02 evidence-accurate SQL policy explanations
@pytest.mark.parametrize("sql,cmd,access,audience", [
    ('create policy "p" on public.products for select using (true);', "SELECT", "read", "anyone"),
    ('create policy "p" on public.reviews for update using (true);', "UPDATE", "write", "anyone"),
    ('create policy "p" on t for insert with check (true);', "INSERT", "write", "anyone"),
    ('create policy "p" on t for delete to authenticated using (true);', "DELETE", "write", "authenticated"),
    ('create policy "p" on t using (true);', "ALL", "read_write", "anyone"),                 # no FOR => ALL
    ('create policy "p" on t for select to service_role using (true);', "SELECT", "read", "roles"),
])
def test_uat02_policy_parser(sql, cmd, access, audience):
    p = parse_policy(sql)
    assert (p["command"], p["access"], p["audience"]) == (cmd, access, audience)


def _policy_finding(sql_cmd: str) -> Finding:
    from app.scanners.sql_policy import classify_policy
    f = Finding(id="F-001", engine="semgrep", rule_id="manaa.supabase.policy-using-true", category="supabase-misconfiguration",
                title="x", severity=Severity.medium, file="m.sql", line=1)
    classify_policy(f, parse_policy(f'create policy "p" on public.products for {sql_cmd} using (true);'))
    return f


def test_uat02_select_policy_never_claims_write_access():
    f = _policy_finding("select")
    for lang in ("en", "ar"):
        e = explain(f, lang)
        assert e["context_required"] is True
        blob = " ".join([e["detected"], e["impact"]])
        if lang == "en":
            assert "does not grant INSERT, UPDATE or DELETE" in e["impact"]
            assert not re.search(r"\b(modify|change|write|edit|delete)\b(?! .*not grant)", e["detected"].lower())
            assert "intended" in e["impact"]
        else:
            assert "لا تمنح INSERT أو UPDATE أو DELETE" in blob
            assert "مقصود" in e["impact"]
    assert f.severity == Severity.low and "read every row" in f.title


def test_uat02_update_policy_states_write_access():
    f = _policy_finding("update")
    e = explain(f, "en")
    assert "modify every existing row" in e["detected"] and f.severity == Severity.high


def test_uat02_corrected_demo_public_read_is_review_item_not_vulnerability(client, fixed_scan):
    h, d = fixed_scan
    pol = [f for f in d["findings"] if f["rule_id"] == "manaa.supabase.policy-using-true"]
    assert pol, "expected the public catalogue policy to be reported for human review"
    for f in pol:
        assert f["status"] == "manual_review_required" and f["severity"] == "low"
        assert f["details"]["command"] == "SELECT"
        ex = client.get(f"/api/scans/{d['id']}/findings/{f['id']}?lang=en", headers=h).json()["explanation"]
        assert "modif" not in ex["detected"].lower() and ex["context_required"]


# ---------------------------------------------------------------- UAT-03 finding-specific remediation, all sections, EN+AR
SECTIONS = ["detected", "why", "evidence", "impact", "remediation", "verification", "limitations_list"]


def test_uat03_every_demo_finding_has_complete_specific_explanation(client, demo_scan):
    h, d = demo_scan
    seen_remediation = set()
    for f in d["findings"]:
        for lang in ("en", "ar"):
            ex = client.get(f"/api/scans/{d['id']}/findings/{f['id']}?lang={lang}", headers=h).json()["explanation"]
            for k in SECTIONS:
                assert ex[k], (f["id"], lang, k)
            if lang == "ar":   # Arabic text really is Arabic (not an English fallback)
                assert re.search(r"[؀-ۿ]", ex["detected"] + ex["impact"]), f["id"]
            else:
                seen_remediation.add(ex["remediation"][0])
    assert len(seen_remediation) >= 8   # not one generic recommendation repeated


def test_uat03_service_role_vs_public_select_remediation_differ():
    sr = Finding(id="F-001", engine="semgrep", rule_id="manaa.supabase.service-role-in-client", category="supabase-misconfiguration",
                 title="t", severity=Severity.critical, file="src/client/lib/supabase.js", line=7,
                 evidence="createClient(url, process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY)")
    a = " ".join(explain(sr, "en")["remediation"])
    b = " ".join(explain(_policy_finding("select"), "en")["remediation"])
    assert "rotate" in a and "server-side" in a and "anon key" in a
    assert "do not remove legitimate public catalogue access" in b and "rotate" not in b


# ---------------------------------------------------------------- UAT-04 / UAT-05 scope + assistant mode from server config
def test_uat04_05_config_reports_real_capabilities(client):
    c = client.get("/api/config").json()
    assert c["uploads_enabled"] is False            # test environment default
    assert c["assistant"]["mode"] in ("ai", "rule_based")
    assert (c["assistant"]["mode"] == "ai") == c["ai_available"]
    assert c["demo_projects"] == 2


def test_uat05_rule_based_answer_never_labelled_ai(client, demo_scan):
    h, d = demo_scan
    a = client.post(f"/api/scans/{d['id']}/assistant", headers=h, json={"question": "What should I fix first?"}).json()
    if not client.get("/api/config").json()["ai_available"]:
        assert a["mode"] == "rule_based" and "not generative AI" in a["limitations"]


# ---------------------------------------------------------------- UAT-06 invalid finding identifiers
def test_uat06_reference_parsing():
    assert find_refs("اشرح F-999") == ["F-999"]
    assert find_refs("explain f-1 and F-002, F‑003 then F-٠٠٤") == ["F-001", "F-002", "F-003", "F-004"]
    assert find_refs("no ids here, just FAQ-12 and F12") == []


def _f(i, sev=Severity.high):
    return Finding(id=f"F-{i:03d}", engine="semgrep", rule_id="manaa.crypto.weak-hash-algorithm", category="weak-crypto",
                   title="t", severity=sev, file="a.js", line=i)


def test_uat06_unknown_id_message_ar_en_and_no_substitution():
    fs = [_f(1, Severity.critical), _f(2), _f(3), _f(4)]
    r = check_refs("اشرح F-999", fs)
    assert r["unknown"] == ["F-999"] and r["valid"] == []
    assert unknown_message(r["unknown"], r["suggestions"], "ar") == \
        "النتيجة F-999 غير موجودة في الفحص الحالي. يمكنك طلب شرح إحدى النتائج التالية: F-001، F-002، F-003."
    assert "does not exist in the current scan" in unknown_message(["F-999"], ["F-001"], "en")
    a = rule_based_answer("اشرح F-999", fs, "ar", "simple")
    assert a.referenced_findings == [] and "F-001 —" not in a.answer      # no unrelated finding explained


def test_uat06_api_mixed_valid_invalid(client, demo_scan):
    h, d = demo_scan
    sid = d["id"]
    r = client.post(f"/api/scans/{sid}/assistant", headers=h, json={"question": "Explain F-999", "lang": "en"}).json()
    assert r["mode"] == "validation" and r["unknown_findings"] == ["F-999"] and r["referenced_findings"] == []
    assert len(r["suggested_findings"]) == 3
    r = client.post(f"/api/scans/{sid}/assistant", headers=h, json={"question": "اشرح F-001 و F-999", "lang": "ar"}).json()
    assert r["unknown_findings"] == ["F-999"] and r["referenced_findings"] == ["F-001"]
    assert "غير موجودة في الفحص الحالي" in r["unknown_notice"]
    # session isolation: another session's request is rejected before any validation
    assert client.post(f"/api/scans/{sid}/assistant", headers=new_session(client), json={"question": "Explain F-001"}).status_code == 404


# ---------------------------------------------------------------- UAT-08 coverage reconciles with the inventory
@pytest.mark.parametrize("which", ["original", "fixed"])
def test_uat08_coverage_reconciles(which, demo_scan, fixed_scan):
    h, d = demo_scan if which == "original" else fixed_scan
    cov = d["coverage"]
    assert sum(cov["breakdown"].values()) == cov["discovered_total"] == len(cov["entries"])
    assert cov["breakdown"]["source"] == cov["files_analyzed"]
    for e in cov["entries"]:
        assert e["category"] in cov["breakdown"] and e["reason_text"]["en"] and e["reason_text"]["ar"]
    paths = {e["path"]: e for e in cov["entries"]}
    assert paths["README.md"]["category"] == "unsupported" and paths["package-lock.json"]["category"] == "dependency"
    assert [s["engine"] for s in cov["scanner_scope"]] == ["semgrep", "manaa-sql", "secrets", "osv"]


def test_uat08_intake_exclusions_are_reported(tmp_path):
    from app.coverage import build_coverage
    from app.models import Coverage, ScannerStatus
    from app.workspace import copy_tree_clean, iter_project_files
    src = tmp_path / "src"
    (src / "node_modules/x").mkdir(parents=True)
    (src / "node_modules/x/i.js").write_text("x")
    (src / ".semgrepignore").write_text("*")
    (src / "a.js").write_text("let a = 1;")
    dst = tmp_path / "dst"
    ex = copy_tree_clean(src, dst)
    st = ScannerStatus(name="s", engine="semgrep", status="completed")
    st.scanned_paths = ["a.js"]
    cov = build_coverage(dst, list(iter_project_files(dst)), ex, Coverage(), {"semgrep": st}, 10**6)
    assert cov.breakdown["excluded"] == 2 and cov.discovered_total == 3 and cov.breakdown["source"] == 1


# ---------------------------------------------------------------- UAT-12 functional test states
def test_uat12_functional_states_are_explicit_and_truthful(client, demo_scan):
    h, d = demo_scan
    ft = d["remediation"]["functional_tests"]
    assert set(ft) == {"not_run", "passed", "failed", "not_available"}
    assert sum(ft.values()) == len(d["findings"])
    assert all(f["functional_test"] in ft for f in d["findings"])
    assert d["remediation"]["static_recheck"]["not_rechecked"] + d["remediation"]["static_recheck"]["not_detected"] + \
        d["remediation"]["static_recheck"]["still_detected"] == len(d["findings"])


def test_uat12_rescan_alone_never_counts_as_passed_test(client):
    from types import SimpleNamespace
    from app.main import functional_state
    scan = SimpleNamespace(source="demo")
    no_test = _f(1)
    no_test.rule_id, no_test.file = "manaa.open-redirect.request-input", "src/server/routes/auth.js"
    rescanned = {"rescan_ms": 12, "still_detected": False, "defensive_test": None}
    assert functional_state(scan, no_test, rescanned) == "not_available"
    hashf = _f(2)
    hashf.rule_id, hashf.file = "manaa.crypto.weak-hash-algorithm", "src/server/utils/hash.js"
    assert functional_state(scan, hashf, rescanned) == "not_run"
    assert functional_state(scan, hashf, {**rescanned, "defensive_test": {"passed": True}}) == "passed"
    assert functional_state(scan, hashf, {**rescanned, "defensive_test": {"passed": False}}) == "failed"
    # uploaded code is never executed, so no test is ever available for uploads
    assert functional_state(SimpleNamespace(source="upload"), hashf, rescanned) == "not_available"
    # end to end: a passed state is only reported together with the executed test's own result
    h = new_session(client)
    sid = client.post("/api/scans/demo/nakhla-market", headers=h).json()["id"]
    d = wait_scan(client, sid, h)
    hf = next(f for f in d["findings"] if f["rule_id"] == "manaa.crypto.weak-hash-algorithm")
    assert hf["functional_test"] == "not_run"
    p = client.get(f"/api/scans/{sid}/findings/{hf['id']}/remediation", headers=h).json()
    client.post(f"/api/scans/{sid}/apply", headers=h, json={"proposal_id": p["proposal_id"], "approved": True})
    f = next(x for x in client.get(f"/api/scans/{sid}", headers=h).json()["findings"] if x["id"] == hf["id"])
    assert f["static_recheck"] == "not_detected"
    assert f["functional_test"] == "passed" and f["verification"]["defensive_test"]["passed"] is True


# ---------------------------------------------------------------- UAT-13 human review workflow
def test_uat13_review_lifecycle_and_report(client, fixed_scan):
    h, d = fixed_scan
    sid, fid = d["id"], d["findings"][0]["id"]
    url = f"/api/scans/{sid}/findings/{fid}/review"
    assert client.put(url, headers=h, json={"status": "intended_behavior", "note": "short"}).status_code == 422
    assert client.put(url, headers=h, json={"status": "made_up", "note": "x" * 20}).status_code == 422
    assert client.put(url, headers=new_session(client), json={"status": "intended_behavior", "note": "x" * 20}).status_code == 404
    r = client.put(url, headers=h, json={"status": "intended_behavior", "note": "products holds only public catalogue fields"}).json()
    rv = r["review"]
    assert rv["status"] == "intended_behavior" and rv["decided_by"] == "human_reviewer" and rv["at"] and rv["updated_at"]
    r = client.put(url, headers=h, json={"status": "accepted_risk", "note": "public read accepted after review by owner"}).json()
    assert r["review"]["history"][0]["status"] == "intended_behavior"
    det = client.get(f"/api/scans/{sid}", headers=h).json()
    f = next(x for x in det["findings"] if x["id"] == fid)
    assert f["status"] == "manual_review_required"            # scanner evidence unchanged
    assert det["reviews"]["reviewed"] == 1 and det["reviews"]["by_status"]["accepted_risk"] == 1
    assert len(det["findings"]) == len(d["findings"])          # nothing suppressed
    rep = client.get(f"/api/scans/{sid}/report", headers=h).json()
    assert rep["reviews"]["reviewed"] == 1 and next(x for x in rep["findings"] if x["id"] == fid)["review"]["note"]
    assert client.delete(url, headers=h).json()["review"] is None
    assert client.get(f"/api/scans/{sid}", headers=h).json()["reviews"]["reviewed"] == 0


# ---------------------------------------------------------------- UAT-14 passport title + bilingual disclaimer
def test_uat14_passport_wording(client, demo_scan):
    h, d = demo_scan
    rep = client.get(f"/api/scans/{d['id']}/report", headers=h).json()
    assert rep["report_title"] == {"en": "Security Passport — Automated Security Assessment Report", "ar": "جواز الأمان — تقرير فحص أمني آلي"}
    for phrase in ("not a formal security certification", "does not guarantee the absence of vulnerabilities", "human review"):
        assert phrase in rep["disclaimer"]["en"]
    assert "مراجعة بشرية" in rep["disclaimer"]["ar"]
    assert rep["coverage"]["discovered_total"] == d["coverage"]["discovered_total"]   # same coverage as dashboard


# ---------------------------------------------------------------- UAT-15 evaluation evidence served from recorded results
def test_uat15_evaluation_evidence(client):
    ev = client.get("/api/evaluation").json()
    runs = {r["id"]: r for r in ev["runs"]}
    h = runs["heldout-revised-rules"]
    assert (h["tp"], h["fp"], h["fn"], h["precision"], h["recall"], h["f1"]) == (30, 1, 3, 96.8, 90.9, 93.8)
    o = runs["original-2026.12.0"]
    assert (o["tp"], o["fp"], o["fn"], o["recall"]) == (31, 0, 7, 81.6)
    assert client.get("/api/evaluation/summary.md").status_code == 200
    blob = client.get("/api/evaluation/evaluation.json").text
    assert "AKIA" not in blob and "-----BEGIN" not in blob and "password" not in blob.lower()


# ---------------------------------------------------------------- UAT-17 counts are produced, not hardcoded
def test_uat17_finding_counts_come_from_scans(demo_scan, fixed_scan):
    assert len(demo_scan[1]["findings"]) > len(fixed_scan[1]["findings"]) >= 1


# ---------------------------------------------------------------- UAT-07 backend messages and titles have Arabic renderings
def test_uat07_backend_text_is_localised(client, demo_scan, fixed_scan):
    from app.i18n import ar
    for h, d in (demo_scan, fixed_scan):
        for n in d["coverage"]["notes"]:
            assert ar(n) != n and re.search(r"[\u0600-\u06FF]", ar(n)), n
        for s in d["scanners"]:
            if s["detail"]:
                assert re.search(r"[\u0600-\u06FF]", s["detail_ar"]), s["detail"]
        for f in d["findings"]:
            assert f["title_ar"] and re.search(r"[\u0600-\u06FF]", f["title_ar"]), f["id"]


def test_uat07_long_scanner_descriptions_stay_out_of_arabic_text():
    from app.explain import arabic_title
    f = Finding(id="F-001", engine="gitleaks", rule_id="gitleaks.generic-api-key", category="exposed-secret",
                title="Detected a Generic API Key, potentially exposing access to various services and sensitive operations.",
                severity=Severity.high, file="src/server/config.js", line=4, is_secret=True)
    for text in (arabic_title(f), explain(f, "ar")["detected"], explain(f, "ar")["why"]):
        assert not re.search(r"[A-Za-z]+(?:[ ,]+[A-Za-z]+){5,}", text), text


def test_uat20_concurrent_scans_are_queued_within_the_memory_limit(monkeypatch, tmp_path):
    """On a 512 MB host only MAX_CONCURRENT_SCANS pipelines may run at once; the rest wait as 'queued'."""
    import threading
    import time as _t
    from dataclasses import replace
    from app import service as svc
    from app.config import settings
    cfg = replace(settings, data_dir=tmp_path, max_concurrent_scans=1)
    store = svc.ScanStore(cfg)
    running, peak, lock = [0], [0], threading.Lock()

    def fake_pipeline(*a, **k):
        with lock:
            running[0] += 1; peak[0] = max(peak[0], running[0])
        _t.sleep(0.6)
        with lock:
            running[0] -= 1
        raise RuntimeError("stop after measuring")   # ends the scan quickly; status becomes failed
    monkeypatch.setattr(svc, "run_pipeline", fake_pipeline)
    sess = store.new_session()
    h = svc.hash_token(sess)
    a = store.start_demo(h, "nakhla-market")
    b = store.start_demo(h, "nakhla-market-fixed")
    _t.sleep(0.3)
    assert {a.status, b.status} == {"running", "queued"}
    for _ in range(50):
        if a.status == b.status == "failed":
            break
        _t.sleep(0.1)
    assert peak[0] == 1
