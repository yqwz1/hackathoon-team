"""Build the sanitised, public evaluation evidence served by the app (/api/evaluation).

Reads the recorded benchmark results in eval/results/ (never re-runs or edits them) and writes
backend/app/evidence/evaluation.json plus a copy of the human-readable summary. Only metrics, counts, fixture
file names of the synthetic benchmark, rule IDs and tool versions are exported — no source code, no secret
values, no evidence lines.

Usage: python eval/build_public_evidence.py
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "backend" / "app" / "evidence"

RUNS = [
    ("original-2026.12.0", "original", "Original set — frozen result", "مجموعة التقييم الأصلية — النتيجة المجمّدة",
     "The first recorded evaluation of ruleset 2026.12.0.", "أول تقييم مسجّل لمجموعة القواعد 2026.12.0."),
    ("original-2026.12.0-rerun", "original", "Original set — reproducibility rerun", "المجموعة الأصلية — إعادة تشغيل للتحقق من التكرار",
     "Same rules, same fixtures, rerun to check the result is reproducible.", "القواعد والنماذج نفسها، أُعيد تشغيلها للتحقق من قابلية تكرار النتيجة."),
    ("original-set-revised-rules", "original", "Original set — revised rules (development set, not independent)",
     "المجموعة الأصلية — القواعد المنقّحة (مجموعة تطوير، وليست مستقلة)",
     "The rules were revised after studying these misses, so this result is not an independent estimate.",
     "نُقّحت القواعد بعد دراسة الأخطاء في هذه المجموعة، لذا فهذه النتيجة ليست تقديرًا مستقلًا."),
    ("heldout-original-rules", "heldout", "Held-out set — original rules (baseline)", "المجموعة المحجوزة — القواعد الأصلية (خط الأساس)",
     "Held-out fixtures committed before any rule change, scanned with the original rules.",
     "نماذج محجوزة حُفظت قبل أي تعديل على القواعد، وفُحصت بالقواعد الأصلية."),
    ("heldout-revised-rules", "heldout", "Held-out set — revised rules (independent result)", "المجموعة المحجوزة — القواعد المنقّحة (النتيجة المستقلة)",
     "The headline result: rules revised on the original set, measured on fixtures they were not tuned on.",
     "النتيجة الرئيسية: قواعد نُقّحت على المجموعة الأصلية وقيست على نماذج لم تُضبط عليها."),
]


def pct(x):
    from decimal import ROUND_HALF_UP, Decimal
    return None if x is None else float(Decimal(str(x * 100 if x <= 1 else x)).quantize(Decimal("0.1"), ROUND_HALF_UP))


def ratio(num: int, den: int):
    from decimal import ROUND_HALF_UP, Decimal
    return None if den == 0 else float((Decimal(num * 100) / Decimal(den)).quantize(Decimal("0.1"), ROUND_HALF_UP))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    runs = []
    for folder, dataset, en, ar, note_en, note_ar in RUNS:
        d = json.loads((ROOT / "results" / folder / "results.json").read_text())
        c, ds, env = d["code_rules"], d["dataset"], d["environment"]
        sec, rem = d.get("secrets", {}), d.get("remediation", {})
        runs.append({
            "id": folder, "dataset": dataset, "label": {"en": en, "ar": ar}, "note": {"en": note_en, "ar": note_ar},
            "evaluated_at": d["generated_at"], "ruleset": env.get("ruleset"), "semgrep": env.get("semgrep"),
            "fixture_files": ds["fixture_files"], "labelled_positives": ds["expected_code_positives"],
            "rules_evaluated": ds.get("rules_evaluated"),
            "tp": c["tp"], "fp": c["fp"], "fn": c["fn"],
            "precision": ratio(c["tp"], c["tp"] + c["fp"]), "recall": ratio(c["tp"], c["tp"] + c["fn"]),
            "f1": ratio(2 * c["tp"], 2 * c["tp"] + c["fp"] + c["fn"]),
            "false_positives": [{"file": x[0], "line": x[1], "rule": x[2]} for x in c["false_positives"]],
            "false_negatives": [{"file": x[0], "line": x[1], "rule": x[2]} for x in c["false_negatives"]],
            "secrets": ({k: sec.get(k) for k in ("tp", "fp", "fn")} | {"recall": pct(sec.get("recall"))}
                        if sec.get("tp") or sec.get("fn") else None),
            "secret_values_in_evidence": len(sec.get("secret_values_in_evidence", []) or []),
            "remediation": {k: rem.get(k) for k in ("attempted", "not_detected_after_fix", "still_detected", "introduced_new_findings")},
            "semgrep_median_ms": d.get("latency_ms", {}).get("semgrep_median"),
        })
    out = {
        "generated_from": "eval/results/*/results.json (recorded runs of eval/run_eval.py; not re-run by this script)",
        "protocol": {"en": "Strict matching: the same rule on the same labelled line is a true positive; any other finding is a false "
                           "positive; an unmatched label is a false negative.",
                     "ar": "مطابقة صارمة: القاعدة نفسها على السطر المُعلَّم نفسه نتيجة صحيحة؛ وأي نتيجة أخرى إنذار خاطئ؛ "
                           "وأي علامة لم تُطابَق نتيجة فائتة."},
        "limitations": {"en": ["Both sets are small, synthetic and written by the rule author.",
                               "The held-out set was written after seeing the original misses (but before any rule change).",
                               "These numbers are not an estimate of real-world accuracy."],
                        "ar": ["المجموعتان صغيرتان واصطناعيتان وكتبهما مؤلف القواعد.",
                               "كُتبت المجموعة المحجوزة بعد الاطلاع على أخطاء المجموعة الأصلية (لكن قبل أي تعديل على القواعد).",
                               "هذه الأرقام ليست تقديرًا للدقة في المشاريع الحقيقية."]},
        "headline": "heldout-revised-rules",
        "runs": runs,
    }
    (OUT / "evaluation.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
    (OUT / "SUMMARY.md").write_text((ROOT / "results" / "SUMMARY.md").read_text())
    print(f"wrote {OUT / 'evaluation.json'} ({len(runs)} runs)")


if __name__ == "__main__":
    main()
