"""Remediation, rescan and verification tests."""
import hashlib
from pathlib import Path

import pytest

from app import ai as ai_mod
from app.remediation import RemediationError, validate_ai_replacement
from conftest import new_session, wait_scan

ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture()
def fresh(client):
    h = new_session(client)
    sid = client.post("/api/scans/demo/nakhla-market", headers=h).json()["id"]
    return h, wait_scan(client, sid, h)


def tree_hash(p: Path) -> str:
    h = hashlib.sha256()
    for f in sorted(p.rglob("*")):
        if f.is_file():
            h.update(f.as_posix().encode() + f.read_bytes())
    return h.hexdigest()


def test_full_remediation_and_verification(client, fresh):
    h, d = fresh
    sid = d["id"]
    fixture_hash = tree_hash(ROOT / "demo/shopfront-vulnerable")
    from app.main import store
    orig_hash = tree_hash(store.scans[sid].original)
    fixable = [f for f in d["findings"] if f["fix_available"]]
    assert len(fixable) == 6
    for f in fixable:
        p = client.get(f"/api/scans/{sid}/findings/{f['id']}/remediation", headers=h).json()
        assert p["kind"] == "template" and p["diff"].startswith("--- a/")
        r = client.post(f"/api/scans/{sid}/apply", headers=h, json={"proposal_id": p["proposal_id"], "approved": True})
        assert r.status_code == 200, r.text
    final = {f["id"]: f for f in client.get(f"/api/scans/{sid}", headers=h).json()["findings"]}
    for f in fixable:
        assert final[f["id"]]["remediation_status"] == "verified_by_test", (f["rule_id"], final[f["id"]]["remediation_status"])
        assert final[f["id"]]["status"] == "fixed_rechecked"
    # Originals untouched: both the repository fixture and the scan's pristine copy
    assert tree_hash(ROOT / "demo/shopfront-vulnerable") == fixture_hash
    assert tree_hash(store.scans[sid].original) == orig_hash
    cmp = client.get(f"/api/scans/{sid}/comparison", headers=h).json()
    assert cmp["after"]["total"] == cmp["before"]["total"] - 6
    patch = client.get(f"/api/scans/{sid}/patch", headers=h).text
    assert "+  element.textContent = message;" in patch and "nakhla-demo-jwt-signing-key-2026" not in patch


def test_manual_findings_have_guidance(client, fresh):
    h, d = fresh
    sqli = next(f for f in d["findings"] if f["rule_id"] == "manaa.sql-injection.string-built-query")
    p = client.get(f"/api/scans/{d['id']}/findings/{sqli['id']}/remediation", headers=h).json()
    assert p["kind"] == "manual" and "parameterised" in p["guidance"]


def test_apply_requires_approval_and_rejects_stale(client, fresh):
    h, d = fresh
    sid = d["id"]
    jwt = [f for f in d["findings"] if f["rule_id"] == "manaa.secrets.hardcoded-jwt-secret"]
    p1 = client.get(f"/api/scans/{sid}/findings/{jwt[0]['id']}/remediation", headers=h).json()
    p2 = client.get(f"/api/scans/{sid}/findings/{jwt[1]['id']}/remediation", headers=h).json()
    assert client.post(f"/api/scans/{sid}/apply", headers=h, json={"proposal_id": p1["proposal_id"], "approved": False}).status_code == 400
    assert client.post(f"/api/scans/{sid}/apply", headers=h, json={"proposal_id": p1["proposal_id"], "approved": True}).status_code == 200
    stale = client.post(f"/api/scans/{sid}/apply", headers=h, json={"proposal_id": p2["proposal_id"], "approved": True})
    assert stale.status_code == 409 and "changed" in stale.json()["detail"]
    assert client.post(f"/api/scans/{sid}/apply", headers=h, json={"proposal_id": "prop_unknown", "approved": True}).status_code == 409


def test_partial_fix_reports_failed_test_then_recovers(client, fresh):
    h, d = fresh
    sid = d["id"]
    jwt = [f for f in d["findings"] if f["rule_id"] == "manaa.secrets.hardcoded-jwt-secret"]
    p = client.get(f"/api/scans/{sid}/findings/{jwt[0]['id']}/remediation", headers=h).json()
    r = client.post(f"/api/scans/{sid}/apply", headers=h, json={"proposal_id": p["proposal_id"], "approved": True}).json()
    assert r["status"] == "verification_failed"  # the sibling literal still exists, so the defensive test fails honestly
    p = client.get(f"/api/scans/{sid}/findings/{jwt[1]['id']}/remediation", headers=h).json()
    client.post(f"/api/scans/{sid}/apply", headers=h, json={"proposal_id": p["proposal_id"], "approved": True})
    final = {f["id"]: f["remediation_status"] for f in client.get(f"/api/scans/{sid}", headers=h).json()["findings"]}
    assert final[jwt[0]["id"]] == final[jwt[1]["id"]] == "verified_by_test"


def test_ai_proposal_validated_and_applied(client, fresh, monkeypatch):
    h, d = fresh
    sid = d["id"]
    sqli = next(f for f in d["findings"] if f["rule_id"] == "manaa.sql-injection.string-built-query")
    line = sqli["line"]

    class P:
        name, model = "fake", "fake-model"

        def structured(self, system, user, schema, tool_name):
            return {"start_line": line, "end_line": line, "explanation": "Use a parameterised query.",
                    "replacement": "  const result = await db.query(\"SELECT id, name, price FROM products WHERE name ILIKE '%' || $1 || '%'\", [String(req.query.q || \"\")]);"}
    monkeypatch.setattr(ai_mod, "get_provider", lambda cfg: P())
    p = client.post(f"/api/scans/{sid}/findings/{sqli['id']}/ai-proposal", headers=h, json={"consent": True}).json()
    assert p["kind"] == "ai" and "$1" in p["diff"]
    r = client.post(f"/api/scans/{sid}/apply", headers=h, json={"proposal_id": p["proposal_id"], "approved": True}).json()
    assert r["status"] == "not_detected_after_fix"  # no defensive test exists for this rule -> no stronger claim


def test_ai_proposal_rejections():
    src = "a\nb\nc\nd\n"
    with pytest.raises(RemediationError):
        validate_ai_replacement(src, 2, 2, "eval(x)")
    with pytest.raises(RemediationError):
        validate_ai_replacement(src, 2, 2, "fetch('https://evil.invalid')")
    with pytest.raises(RemediationError):
        validate_ai_replacement(src, 0, 9, "x")
    assert validate_ai_replacement(src, 2, 2, "B") == "a\nB\nc\nd\n"
