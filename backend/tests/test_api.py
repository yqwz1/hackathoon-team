"""API integration, session isolation and invalid-input tests."""
import io
import zipfile

from conftest import new_session, wait_scan


def test_health(client):
    d = client.get("/api/health").json()
    assert d["status"] == "ok" and d["engines"]["semgrep"]


def test_security_headers(client):
    r = client.get("/api/health")
    assert "default-src 'self'" in r.headers["content-security-policy"]
    assert r.headers["x-content-type-options"] == "nosniff"


def test_session_required(client):
    assert client.get("/api/scans").status_code == 401
    assert client.get("/api/scans", headers={"X-Session-Token": "forged"}).status_code == 401


def test_session_isolation(client, demo_scan):
    h, d = demo_scan
    other = new_session(client)
    sid = d["id"]
    for path in ["", "/report", "/architecture", "/patch", "/comparison", f"/findings/{d['findings'][0]['id']}"]:
        assert client.get(f"/api/scans/{sid}{path}", headers=other).status_code == 404, path
    assert client.post(f"/api/scans/{sid}/assistant", headers=other, json={"question": "hi"}).status_code == 404
    assert client.delete(f"/api/scans/{sid}", headers=other).status_code == 404
    assert all(s["id"] != sid for s in client.get("/api/scans", headers=other).json())


def test_unknown_demo_and_invalid_input(client):
    h = new_session(client)
    assert client.post("/api/scans/demo/../../etc", headers=h).status_code in (404, 405)
    assert client.post("/api/scans/demo/not-a-demo", headers=h).status_code == 404
    assert client.get("/api/scans/" + "x" * 100, headers=h).status_code == 404


def test_assistant_validation(client, demo_scan):
    h, d = demo_scan
    sid = d["id"]
    assert client.post(f"/api/scans/{sid}/assistant", headers=h, json={"question": ""}).status_code == 422
    assert client.post(f"/api/scans/{sid}/assistant", headers=h, json={"question": "x" * 2001}).status_code == 422
    assert client.post(f"/api/scans/{sid}/assistant", headers=h, json={"question": "hi", "lang": "fr"}).status_code == 422


def test_uploads_disabled_by_default(client):
    h = new_session(client)
    r = client.post("/api/scans/upload", headers=h, files={"file": ("p.zip", b"PK", "application/zip")})
    assert r.status_code == 403


def _zip(entries):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for n, data in entries:
            z.writestr(n, data)
    return buf.getvalue()


def test_upload_flow_when_enabled(client, monkeypatch):
    from app import main
    monkeypatch.setattr(main.cfg, "public_uploads_enabled", True)
    h = new_session(client)
    bad = client.post("/api/scans/upload", headers=h, files={"file": ("p.zip", _zip([("../x.js", "1")]), "application/zip")})
    assert bad.status_code == 400 and "traversal" in bad.json()["detail"]
    assert client.post("/api/scans/upload", headers=h, files={"file": ("p.txt", b"x", "text/plain")}).status_code == 400
    good = client.post("/api/scans/upload", headers=h, files={"file": ("myapp.zip", _zip([
        ("src/app.js", 'const cp = require("child_process");\nfunction f(x){ cp.exec("ls " + x); }\n')]), "application/zip")})
    assert good.status_code == 200, good.text
    d = wait_scan(client, good.json()["id"], h)
    assert d["status"] == "completed" and d["source"] == "upload"
    assert [f["rule_id"] for f in d["findings"]] == ["manaa.command-injection.child-process-exec"]
    # uploaded code is never executed: no defensive tests for uploads
    assert d["findings"][0]["defensive_test_available"] is False
    assert client.delete(f"/api/scans/{d['id']}", headers=h).json()["deleted"]
    assert client.get(f"/api/scans/{d['id']}", headers=h).status_code == 404


def test_rate_limit(client, monkeypatch):
    from app import main
    monkeypatch.setattr(main.cfg, "scan_rate_limit_per_minute", 1)
    main._hits.clear()
    h = new_session(client)
    codes = [client.post("/api/scans/demo/nakhla-market-fixed", headers=h).status_code for _ in range(3)]
    assert codes[0] == 200 and 429 in codes[1:]
    main._hits.clear()


def test_report_contents(client, demo_scan):
    h, d = demo_scan
    r = client.get(f"/api/scans/{d['id']}/report", headers=h).json()
    assert "not a formal security certification" in r["disclaimer"]["en"]
    assert "ليس شهادة أمنية رسمية" in r["disclaimer"]["ar"]
    assert r["report_title"]["ar"] == "جواز الأمان — تقرير فحص أمني آلي"
    assert len(r["source_fingerprint_sha256"]) == 64 and r["ruleset_version"]
    assert {s["engine"] for s in r["scanners"]} >= {"semgrep", "osv"}
    assert sum(r["findings_summary"].values()) == len(d["findings"])


def test_spa_fallback_and_api_404(client):
    assert client.get("/api/does-not-exist").status_code == 404
    assert client.get("/dashboard").status_code == 200


def test_chunked_post_without_length_refused(client):
    h = new_session(client)
    r = client.post("/api/scans/demo/nakhla-market", headers={**h, "Transfer-Encoding": "chunked"}, content=iter([b""]))
    assert r.status_code == 411
