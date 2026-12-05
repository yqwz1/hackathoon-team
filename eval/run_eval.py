"""MANA'A reproducible evaluation.

Runs the real Semgrep ruleset and the real secret engine over eval/fixtures (authored separately from the
rule-development tests in backend/rules/tests), compares against ground truth, applies every available
fix template to an isolated copy, rescans, and writes machine-readable + human-readable results.

Ground truth: a line ending in `// EXPECT <rule-id>` or `-- EXPECT <rule-id>` is a true positive for that rule
on that line; any other finding is a false positive. Secret ground truth lives in expected_secrets.json.
Usage:
  python3 eval/run_eval.py                                    # current rules, original fixtures -> eval/results/
  python3 eval/run_eval.py --rules eval/rulesets/2026.12.0 --fixtures eval/heldout/fixtures --out eval/results/heldout-original-rules
"""
from __future__ import annotations

import argparse

import json
import platform
import re
import shutil
import statistics
import sys
import tempfile
import time
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from app.config import Settings  # noqa: E402
from app.pipeline import dedupe  # noqa: E402
from app.remediation import build_template_fix  # noqa: E402
from app.scanners.secrets_scanner import run_secrets  # noqa: E402
from app.scanners.semgrep_scanner import run_semgrep, semgrep_version  # noqa: E402
from app.scanners.sql_rls import run_sql_rls  # noqa: E402
from app.workspace import write_scanner_controls  # noqa: E402

FIX = ROOT / "eval" / "fixtures"
OUT = ROOT / "eval" / "results"
LABEL = "original set"
SQL_RLS = True
EXPECT = re.compile(r"(?://|--)\s*EXPECT\s+(manaa\.[\w.\-]+)")
TEMPLATES = {"manaa.crypto.weak-hash-algorithm": "weak-hash-to-sha256", "manaa.secrets.hardcoded-jwt-secret": "jwt-secret-from-env",
             "manaa.cors.wildcard-origin": "cors-allowlist-from-env", "manaa.xss.dom-inner-html-assignment": "innerhtml-to-textcontent",
             "manaa.supabase.rls-disabled": "rls-enable"}


def prf(tp, fp, fn):
    p = tp / (tp + fp) if tp + fp else None
    r = tp / (tp + fn) if tp + fn else None
    f = 2 * p * r / (p + r) if p and r else (0.0 if p is not None and r is not None else None)
    return p, r, f


def code_scan(work, cfg):
    fs, st = run_semgrep(work, cfg)
    if SQL_RLS:
        fs = fs + run_sql_rls(work)[0]
    return fs, st


def main():
    global FIX, OUT, LABEL, SQL_RLS
    ap = argparse.ArgumentParser()
    ap.add_argument("--rules", default=None)
    ap.add_argument("--fixtures", default=None)
    ap.add_argument("--out", default=None)
    ap.add_argument("--label", default=None)
    a = ap.parse_args()
    cfg = Settings()
    if a.rules:
        cfg.rules_dir = (ROOT / a.rules).resolve()
    if a.fixtures:
        FIX = (ROOT / a.fixtures).resolve()
    if a.out:
        OUT = (ROOT / a.out).resolve()
    LABEL = a.label or str(FIX.relative_to(ROOT))
    SQL_RLS = cfg.ruleset_version >= "2026.12.1"
    work = Path(tempfile.mkdtemp(prefix="manaa-eval-")) / "p"
    shutil.copytree(FIX, work)
    write_scanner_controls(work)

    expected = set()
    for f in sorted(work.rglob("*")):
        if f.is_file() and f.suffix in {".js", ".jsx", ".ts", ".tsx", ".sql"}:
            for i, line in enumerate(f.read_text().splitlines(), 1):
                m = EXPECT.search(line)
                if m:
                    expected.add((f.relative_to(work).as_posix(), i, m.group(1)))

    # ---- code rules: 5 timed runs, results from the first
    times = []
    findings = None
    for _ in range(5):
        t0 = time.monotonic()
        fs, st = code_scan(work, cfg)
        times.append((time.monotonic() - t0) * 1000)
        assert st.status == "completed", st
        findings = findings or fs
    actual = {(f.file, f.line, f.rule_id) for f in findings}
    tp = expected & actual
    fp = actual - expected
    fn = expected - actual
    per_rule = defaultdict(lambda: {"tp": 0, "fp": 0, "fn": 0})
    for _, _, r in tp:
        per_rule[r]["tp"] += 1
    for _, _, r in fp:
        per_rule[r]["fp"] += 1
    for _, _, r in fn:
        per_rule[r]["fn"] += 1
    rules_out = {}
    for r, c in sorted(per_rule.items()):
        p, rc, f1 = prf(c["tp"], c["fp"], c["fn"])
        rules_out[r] = {**c, "precision": p, "recall": rc, "f1": f1}
    P, R, F1 = prf(len(tp), len(fp), len(fn))
    files_scanned = sum(1 for f in work.rglob("*") if f.is_file() and f.name != ".semgrepignore")
    negative_files = sorted({f.relative_to(work).as_posix() for f in work.rglob("neg_*")})

    # ---- secrets
    sec_file = FIX.parent / "expected_secrets.json"
    exp_sec = json.loads(sec_file.read_text()) if sec_file.exists() and (work / "secrets").exists() else {}
    exp_sec_set = {(k, ln) for k, v in exp_sec.items() if not k.startswith("_") for ln in v}
    t0 = time.monotonic()
    sfs, sst = run_secrets(work / "secrets", cfg) if exp_sec else ([], type("S", (), {"engine": "n/a", "version": ""})())
    sec_ms = (time.monotonic() - t0) * 1000
    sfs = dedupe(sfs)
    act_sec = {(f"secrets/{f.file}", f.line) for f in sfs}
    stp, sfp, sfn = exp_sec_set & act_sec, act_sec - exp_sec_set, exp_sec_set - act_sec
    sP, sR, sF = prf(len(stp), len(sfp), len(sfn))
    leaked = [f.file for f in sfs if any(s in f.evidence for s in ["c9f1e7a2b8d34f6e0a1b5c7d9e2f4a6b8c0d1e3f", "EvalFixturePassw0rd", "EvalFixtureSecretPassword2026", "Zq8eVaLfIxTuRe2026xKp4mNw7rTy"])]

    # ---- remediation: apply each template fix (one file at a time, re-scanning between), then verify
    rem = []
    for f in sorted(findings, key=lambda x: (x.file, -(x.start_offset or 0))):
        if f.rule_id not in TEMPLATES or (f.file, f.line, f.rule_id) not in expected:
            continue
        cur_fs, _ = code_scan(work, cfg)
        cur = next((c for c in cur_fs if c.file == f.file and c.rule_id == f.rule_id and c.line == f.line), None)
        if cur is None:
            rem.append({"file": f.file, "rule": f.rule_id, "outcome": "already_resolved"})
            continue
        if not cur.fix_available:  # mirror the app: no reviewed template applies to this sink (e.g. insertAdjacentHTML)
            continue
        try:
            new = build_template_fix(work, cur, TEMPLATES[f.rule_id])
        except Exception as exc:  # noqa: BLE001
            rem.append({"file": f.file, "rule": f.rule_id, "outcome": f"template_error: {exc}"})
            continue
        before_other = {(c.rule_id, c.line) for c in cur_fs if c.file == f.file and c is not cur}
        (work / f.file).write_bytes(new)
        after, st = code_scan(work, cfg)
        still = any(a.file == f.file and a.rule_id == f.rule_id and a.line == f.line for a in after)
        introduced = [(a.rule_id, a.line) for a in after if a.file == f.file and (a.rule_id, a.line) not in before_other and a.rule_id != f.rule_id]
        rem.append({"file": f.file, "rule": f.rule_id, "outcome": "still_detected" if still else "not_detected_after_fix",
                    "new_findings_introduced": introduced, "parse_ok": st.status == "completed"})

    # ---- demo end-to-end latency (vulnerable fixture, full pipeline incl. secrets; OSV disabled for determinism)
    from app.pipeline import run_pipeline
    from app.workspace import copy_tree_clean
    cfg_demo = Settings()
    cfg_demo.osv_enabled = False
    demo_ms = []
    for _ in range(3):
        d = Path(tempfile.mkdtemp()) / "demo"
        d.mkdir()
        copy_tree_clean(ROOT / "demo" / "shopfront-vulnerable", d)
        demo_ms.append(run_pipeline(d, cfg_demo)["duration_ms"])

    result = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "environment": {"python": platform.python_version(), "platform": platform.platform(), "semgrep": semgrep_version(cfg),
                        "secret_engine": f"{sst.engine} {sst.version}", "ruleset": cfg.ruleset_version},
        "label": LABEL, "fixtures": str(FIX.relative_to(ROOT)),
        "dataset": {"fixture_files": files_scanned, "expected_code_positives": len(expected), "negative_files": len(negative_files),
                    "expected_secret_lines": len(exp_sec_set), "rules_evaluated": len({r for _, _, r in expected})},
        "code_rules": {"tp": len(tp), "fp": len(fp), "fn": len(fn), "precision": P, "recall": R, "f1": F1, "per_rule": rules_out,
                       "false_positives": sorted(map(list, fp)), "false_negatives": sorted(map(list, fn))},
        "secrets": {"tp": len(stp), "fp": len(sfp), "fn": len(sfn), "precision": sP, "recall": sR, "f1": sF,
                    "false_positives": sorted(map(list, sfp)), "false_negatives": sorted(map(list, sfn)),
                    "secret_values_in_evidence": leaked},
        "latency_ms": {"semgrep_fixture_suite_runs": [round(x) for x in times], "semgrep_median": round(statistics.median(times)),
                       "secret_scan": round(sec_ms), "demo_full_pipeline_runs": demo_ms, "demo_full_pipeline_median": round(statistics.median(demo_ms))},
        "remediation": {"attempted": len(rem), "not_detected_after_fix": sum(r["outcome"] == "not_detected_after_fix" for r in rem),
                        "still_detected": sum(r["outcome"] == "still_detected" for r in rem),
                        "introduced_new_findings": sum(bool(r.get("new_findings_introduced")) for r in rem), "details": rem},
    }
    OUT.mkdir(exist_ok=True)
    (OUT / "results.json").write_text(json.dumps(result, indent=2))
    (OUT / "REPORT.md").write_text(render(result))
    print(render(result))


def pct(x):
    from decimal import ROUND_HALF_UP, Decimal
    return "n/a" if x is None else f"{Decimal(repr(round(x * 100, 6))).quantize(Decimal('0.1'), rounding=ROUND_HALF_UP)}%"


def render(r):
    c, s, L, m, d = r["code_rules"], r["secrets"], r["latency_ms"], r["remediation"], r["dataset"]
    lines = [
        f"# MANA'A evaluation — {r['label']} (ruleset {r['environment']['ruleset']})", "",
        f"Generated {r['generated_at']} by `python3 eval/run_eval.py` on `{r['fixtures']}`.", "",
        f"Environment: Semgrep {r['environment']['semgrep']}, secret engine {r['environment']['secret_engine']}, ruleset {r['environment']['ruleset']}, Python {r['environment']['python']}.", "",
        "## Dataset", "",
        f"- {d['fixture_files']} synthetic fixture files authored for evaluation, separate from the rule-development tests.",
        f"- {d['expected_code_positives']} labelled code positives across {d['rules_evaluated']} rules; {d['negative_files']} negative (safe-code) files.",
        f"- {d['expected_secret_lines']} labelled secret lines.", "",
        "## Code rules (Semgrep + MANA'A ruleset)", "",
        f"| TP | FP | FN | Precision | Recall | F1 |", "|---|---|---|---|---|---|",
        f"| {c['tp']} | {c['fp']} | {c['fn']} | {pct(c['precision'])} | {pct(c['recall'])} | {pct(c['f1'])} |", "",
        "| Rule | TP | FP | FN | Precision | Recall |", "|---|---|---|---|---|---|",
    ]
    for k, v in c["per_rule"].items():
        lines.append(f"| `{k}` | {v['tp']} | {v['fp']} | {v['fn']} | {pct(v['precision'])} | {pct(v['recall'])} |")
    lines += ["", "False negatives (missed):", ""] + [f"- `{a}:{b}` — {x}" for a, b, x in c["false_negatives"]] + [""]
    lines += ["False positives:", ""] + ([f"- `{a}:{b}` — {x}" for a, b, x in c["false_positives"]] or ["- none"]) + [""]
    lines += ["## Secret detection", "",
              f"| TP | FP | FN | Precision | Recall | F1 |", "|---|---|---|---|---|---|",
              f"| {s['tp']} | {s['fp']} | {s['fn']} | {pct(s['precision'])} | {pct(s['recall'])} | {pct(s['f1'])} |", "",
              f"Missed: {', '.join(f'{a}:{b}' for a, b in s['false_negatives']) or 'none'}. False positives: {', '.join(f'{a}:{b}' for a, b in s['false_positives']) or 'none'}.",
              f"Full secret values found in redacted evidence: {len(s['secret_values_in_evidence'])}.", "",
              "## Latency", "",
              f"- Semgrep over the full fixture suite: median {L['semgrep_median']} ms (runs: {L['semgrep_fixture_suite_runs']}).",
              f"- Secret scan of fixtures: {L['secret_scan']} ms.",
              f"- Full demo pipeline (Semgrep + secrets, OSV disabled): median {L['demo_full_pipeline_median']} ms (runs: {L['demo_full_pipeline_runs']}).", "",
              "## Remediation templates", "",
              f"- Template fixes attempted on true positives: {m['attempted']}.",
              f"- No longer detected by the original rule after rescan: {m['not_detected_after_fix']}; still detected: {m['still_detected']}.",
              f"- Fixes that introduced a different finding in the same file: {m['introduced_new_findings']}.",
              "- \"No longer detected\" is a static result. Behavioural verification by defensive tests exists only for the controlled demo (see backend/tests/test_remediation.py).", "",
              "## Limitations", "",
              "- Small, synthetic dataset written by the same team that wrote the rules: these numbers show the rules behave as designed on known patterns and quantify known blind spots. They are **not** an estimate of real-world precision or recall.",
              "- Line-level matching: a finding on a different line from the label counts as both a FP and a FN.",
              "- Dependency (OSV) detection is not part of this benchmark because it depends on a live external database."]
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    main()
