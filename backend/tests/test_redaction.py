"""Secret redaction tests: secret values must never appear in API output, patches or AI context."""
from app.scanners.common import redact_line

DEMO_SECRETS = ["nakhla-demo-jwt-signing-key-2026", "7f3a9c2e5b8d1f4a6c0e9b2d7a5f3c8e91b4d6a2", "NakhlaDemoPass2026",
                "b8e2f71c4a9d3065e1f7c2a8d4b6093e5f1a7c2d"]


def test_redact_line_masks_common_forms():
    cases = {
        'const API_KEY = "sk_live_abcdefghijklmnop";': "abcdefghijklmnop",
        "DATABASE_URL=postgres://u:SuperSecretPw@h/db": "SuperSecretPw",
        "token: ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789": "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
        "password = 'hunter2hunter2'": "hunter2hunter2",
    }
    for line, secret in cases.items():
        assert secret not in redact_line(line), line


def test_redact_keeps_non_secret_code_readable():
    assert "sub: user.id" in redact_line('jwt.sign({ sub: user.id }, "abcdefghijkl")')


def test_no_secret_in_scan_api_output(client, demo_scan):
    h, d = demo_scan
    import json
    body = json.dumps(client.get(f"/api/scans/{d['id']}", headers=h).json())
    for s in DEMO_SECRETS:
        assert s not in body
    for f in d["findings"]:
        detail = json.dumps(client.get(f"/api/scans/{d['id']}/findings/{f['id']}", headers=h).json())
        for s in DEMO_SECRETS:
            assert s not in detail, f["id"]
    report = json.dumps(client.get(f"/api/scans/{d['id']}/report", headers=h).json())
    for s in DEMO_SECRETS:
        assert s not in report


def test_secret_findings_flagged(demo_scan):
    _, d = demo_scan
    secrets = [f for f in d["findings"] if f["is_secret"]]
    assert {f["file"] for f in secrets} >= {".env", "src/server/config.js", "src/server/utils/tokens.js"}
