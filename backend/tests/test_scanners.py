"""Scanner integration tests (real Semgrep and secret engine; OSV via an injected mock client)."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

from app.config import Settings
from app.models import Coverage
from app.pipeline import run_pipeline
from app.scanners.common import run_tool
from app.scanners.deps_scanner import OSV_QUERYBATCH, collect_dependencies, parse_yarn_lock, run_osv
from app.scanners.semgrep_scanner import run_semgrep
from app.workspace import copy_tree_clean, write_scanner_controls

ROOT = Path(__file__).resolve().parents[2]
EXPECTED_VULN_RULES = {
    "manaa.sql-injection.string-built-query", "manaa.command-injection.child-process-exec",
    "manaa.xss.react-dangerously-set-inner-html", "manaa.xss.dom-inner-html-assignment",
    "manaa.secrets.hardcoded-jwt-secret", "manaa.crypto.weak-hash-algorithm", "manaa.cors.wildcard-origin",
    "manaa.path-traversal.fs-request-input", "manaa.open-redirect.request-input",
    "manaa.supabase.service-role-in-client", "manaa.supabase.rls-disabled", "manaa.supabase.policy-using-true",
}


def project(tmp_path, name):
    d = tmp_path / name
    d.mkdir()
    copy_tree_clean(ROOT / "demo" / name, d)
    return d


def test_semgrep_rule_unit_tests_pass():
    r = subprocess.run(["semgrep", "--test", "--metrics=off", "--config", str(ROOT / "backend/rules"),
                        str(ROOT / "backend/rules/tests")], capture_output=True, text=True, timeout=300)
    assert "All tests passed" in (r.stdout + r.stderr), r.stdout[-2000:]


def test_sql_rules_on_dev_fixture(tmp_path):
    d = tmp_path / "p"
    d.mkdir()
    shutil.copy(ROOT / "backend/tests/sql_rule_fixtures/rls.sql", d / "rls.sql")
    write_scanner_controls(d)
    fs, st = run_semgrep(d, Settings())
    assert st.status == "completed"
    assert sorted((f.rule_id, f.line) for f in fs) == [("manaa.supabase.policy-using-true", 7), ("manaa.supabase.rls-disabled", 3)]


def test_semgrep_on_vulnerable_demo(tmp_path):
    d = project(tmp_path, "shopfront-vulnerable")
    write_scanner_controls(d)
    fs, st = run_semgrep(d, Settings())
    assert st.status == "completed" and st.version
    assert {f.rule_id for f in fs} == EXPECTED_VULN_RULES
    for f in fs:
        assert f.file and f.line > 0 and f.cwe and f.cwe.startswith("CWE-")


def test_corrected_demo_has_only_review_item(tmp_path):
    d = project(tmp_path, "shopfront-fixed")
    r = run_pipeline(d, Settings())
    rules = [f.rule_id for f in r["findings"]]
    assert rules == ["manaa.supabase.policy-using-true"], rules  # public read policy: intentional, needs review


def test_secret_engine_detects_demo_secrets(tmp_path):
    d = project(tmp_path, "shopfront-vulnerable")
    r = run_pipeline(d, Settings())
    sec = [s for s in r["scanners"] if s.name == "Secret detection"][0]
    assert sec.status == "completed"
    files = {f.file for f in r["findings"] if f.engine in ("gitleaks", "detect-secrets")}
    assert ".env" in files and "src/server/config.js" in files


def test_semgrep_unavailable_reported(tmp_path):
    c = Settings()
    c.semgrep_bin = "semgrep-does-not-exist"
    fs, st = run_semgrep(tmp_path, c)
    assert st.status == "unavailable" and fs == []


def test_scanner_timeout(tmp_path):
    r = run_tool(["sleep", "5"], tmp_path, 1, tmp_path / "home")
    assert r.timed_out and r.duration_ms < 4000


def test_semgrep_timeout_status(tmp_path, monkeypatch):
    import app.scanners.semgrep_scanner as s
    from app.scanners.common import RunResult
    monkeypatch.setattr(s, "run_tool", lambda *a, **k: RunResult(-9, "", "timeout", 1000, timed_out=True))
    fs, st = s.run_semgrep(tmp_path, Settings(), timeout_s=1)
    assert st.status == "timeout" and fs == []


def test_scanner_env_has_no_credentials(tmp_path, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-ant-should-not-leak")
    r = run_tool(["env"], tmp_path, 5, tmp_path / "home")
    assert "sk-ant-should-not-leak" not in r.stdout and "ANTHROPIC" not in r.stdout


# ------------------------------------------------------------------ dependencies
def test_lockfile_v3_and_coverage(tmp_path):
    d = project(tmp_path, "shopfront-vulnerable")
    cov = Coverage()
    pkgs = collect_dependencies(d, cov)
    assert ("lodash", "4.17.15", "package-lock.json") in pkgs
    assert cov.dependency_coverage == "complete" and cov.dependencies_resolved == 7


def test_lockfile_v1(tmp_path):
    (tmp_path / "package.json").write_text("{}")
    (tmp_path / "package-lock.json").write_text(json.dumps({"lockfileVersion": 1, "dependencies": {
        "a": {"version": "1.0.0", "dependencies": {"b": {"version": "2.0.0"}}}}}))
    pkgs = collect_dependencies(tmp_path, Coverage())
    assert sorted(p[:2] for p in pkgs) == [("a", "1.0.0"), ("b", "2.0.0")]


def test_yarn_lock(tmp_path):
    (tmp_path / "yarn.lock").write_text('"@scope/pkg@^1.0.0":\n  version "1.2.3"\nlodash@^4.17.0:\n  version "4.17.20"\n')
    assert sorted(p[:2] for p in parse_yarn_lock(tmp_path / "yarn.lock", "yarn.lock")) == [("@scope/pkg", "1.2.3"), ("lodash", "4.17.20")]


def test_no_lockfile_marks_incomplete(tmp_path):
    (tmp_path / "package.json").write_text(json.dumps({"dependencies": {"x": "^1"}}))
    cov = Coverage()
    assert collect_dependencies(tmp_path, cov) == []
    assert cov.dependency_coverage == "incomplete" and any("no lockfile" in n for n in cov.notes)


def test_osv_parsing_with_mock(tmp_path):
    d = project(tmp_path, "shopfront-vulnerable")
    calls = []

    def post(url, body):
        assert url == OSV_QUERYBATCH
        calls.append(body)
        return {"results": [{"vulns": [{"id": "TEST-0001"}]} if q["package"]["name"] == "lodash" else {}
                            for q in body["queries"]]}

    def get(url):
        return {"id": "TEST-0001", "summary": "Synthetic advisory (test fixture)", "aliases": ["CVE-0000-0001"],
                "database_specific": {"severity": "HIGH", "cwe_ids": ["CWE-1321"]},
                "affected": [{"package": {"name": "lodash"}, "ranges": [{"events": [{"introduced": "0"}, {"fixed": "4.17.21"}]}]}],
                "references": [{"url": "https://example.invalid/advisory"}]}
    c = Settings()
    c.osv_enabled = True
    fs, st = run_osv(d, c, Coverage(), post, get)
    assert st.status == "completed" and len(fs) == 1
    f = fs[0]
    assert (f.package, f.version, f.fixed_versions, f.severity.value, f.cwe) == ("lodash", "4.17.15", ["4.17.21"], "high", "CWE-1321")
    assert len(calls[0]["queries"]) == 7


def test_osv_unreachable_is_reported(tmp_path):
    d = project(tmp_path, "shopfront-vulnerable")

    def post(url, body):
        raise ConnectionError("offline")
    c = Settings()
    c.osv_enabled = True
    cov = Coverage()
    fs, st = run_osv(d, c, cov, post, lambda u: {})
    assert st.status == "unavailable" and "NOT assessed" in st.detail and fs == []
    assert cov.dependency_coverage == "unavailable"


FAKE_GITLEAKS = '''#!/usr/bin/env python3
import json, sys
args = sys.argv[1:]
if args[:1] == ["version"]:
    print("8.21.2"); sys.exit(0)
out = args[args.index("--report-path") + 1]
assert "--redact=100" in args
json.dump([{"RuleID": "generic-api-key", "Description": "Generic API Key", "File": "./src/server/config.js",
            "StartLine": 4, "EndLine": 4, "Secret": "REDACTED", "Match": "REDACTED"}], open(out, "w"))
'''


def test_gitleaks_report_parsing_with_stub(tmp_path):
    stub = tmp_path / "gitleaks"
    stub.write_text(FAKE_GITLEAKS)
    stub.chmod(0o755)
    d = project(tmp_path, "shopfront-vulnerable")
    from app.scanners import secrets_scanner as ss
    ss._VERSION_CACHE.clear()
    c = Settings()
    c.gitleaks_bin = str(stub)
    fs, st = ss.run_secrets(d, c)
    assert st.engine == "gitleaks+detect-secrets" and st.status == "completed" and st.version.startswith("8.21.2")
    gl = [f for f in fs if f.engine == "gitleaks"]
    assert len(gl) == 1 and gl[0].file == "src/server/config.js" and gl[0].is_secret
    from app.pipeline import dedupe
    merged = [f for f in dedupe(fs) if f.file == "src/server/config.js"]
    assert len(merged) == 1 and merged[0].status.value == "corroborated" and merged[0].corroborated_by
    assert "7f3a9c2e5b8d1f4a6c0e9b2d7a5f3c8e91b4d6a2" not in fs[0].evidence
    assert not list((c.data_dir / "home").glob("gitleaks-*.json")), "raw report must be deleted"
    ss._VERSION_CACHE.clear()


def test_gitleaks_failure_falls_back(tmp_path):
    stub = tmp_path / "gitleaks"
    stub.write_text("#!/bin/sh\nexit 2\n")
    stub.chmod(0o755)
    d = project(tmp_path, "shopfront-vulnerable")
    from app.scanners import secrets_scanner as ss
    ss._VERSION_CACHE.clear()
    c = Settings()
    c.gitleaks_bin = str(stub)
    fs, st = ss.run_secrets(d, c)
    assert st.engine == "detect-secrets" and "fallback" in st.detail and fs
    ss._VERSION_CACHE.clear()


def test_two_engines_agreeing_is_corroborated_not_verified():
    from app.models import Finding, Severity
    from app.pipeline import dedupe
    sem = Finding(id="", engine="semgrep", rule_id="manaa.secrets.hardcoded-jwt-secret", category="hardcoded-secret", title="t",
                  severity=Severity.high, file="a.js", line=3, evidence="x")
    sec = Finding(id="", engine="gitleaks", rule_id="gitleaks.generic-api-key", category="exposed-secret", title="t",
                  severity=Severity.high, file="a.js", line=3, evidence="x", is_secret=True)
    out = dedupe([sem, sec])
    assert len(out) == 1 and out[0].status.value == "corroborated" and out[0].corroborated_by == ["gitleaks"]
