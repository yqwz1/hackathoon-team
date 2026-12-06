# Benchmark summary (all numbers from actual runs of `eval/run_eval.py`)

Matching protocol (strict): same rule on the same labelled line = TP; any other finding = FP; unmatched label = FN.

| Run | Ruleset | Files | Labelled positives | TP | FP | FN | Precision | Recall | F1 | Semgrep median |
|---|---|---|---|---|---|---|---|---|---|---|
| Original set — frozen result | 2026.12.0 | 59 | 38 | 31 | 0 | 7 | 100.0% | 81.6% | 89.9% | 2.2 s |
| Original set — rerun (reproducibility) | 2026.12.0 | 59 | 38 | 31 | 0 | 7 | 100.0% | 81.6% | 89.9% | 2.1 s |
| Original set — revised rules (**development set, not independent**) | 2026.12.1 | 59 | 38 | 35 | 2 | 3 | 94.6% | 92.1% | 93.3% | 2.1 s |
| Held-out set — original rules (baseline) | 2026.12.0 | 46 | 33 | 23 | 1 | 10 | 95.8% | 69.7% | 80.7% | 2.1 s |
| **Held-out set — revised rules (independent result)** | **2026.12.1** | 46 | 33 | **30** | **1** | **3** | **96.8%** | **90.9%** | **93.8%** | 2.1 s |

Secret detection (original set only, detect-secrets 1.5.0): 4 TP, 0 FP, 1 FN (recall 80%). Gitleaks results come from CI (see `docs/11_TEST_REPORT.md`).
Remediation templates: 12/12 (original set) and 8/8 (held-out) applied fixes were no longer detected by the original rule after rescan; 0 introduced a new finding. This is static evidence only.
Full demo pipeline (Semgrep + SQL check + secrets, OSV off): median ≈ 2.0 s.

## How the revision was done
1. The 7 original misses were analysed (`eval/results/original-2026.12.0/`).
2. The held-out set was written and **committed before any rule change** (`git log -- eval/heldout`).
3. Rule changes were limited to the classes of the original misses: multi-part SQL concatenation, SQL returned by helper functions, `spawn(..., {shell: true})`, `insertAdjacentHTML`/`outerHTML`, string-built `setTimeout`/`setInterval`, redirect via a local variable, and a new deterministic check for tables created without RLS (`manaa.supabase.rls-not-enabled`).
4. Deliberately not added (no original miss motivated them): aliasing via `require(...).exec`, wrapper functions, `document.write`, cross-file data flow.

## Remaining errors on the held-out set (revised rules)
- FN `hard/alias_exec.js` — `const run = require("child_process").exec` alias (intra-file rules do not track aliases).
- FN `hard/wrapped_redirect.js` — request value passed through a wrapper function (no inter-procedural analysis).
- FN `web/widgets/legacy.js` — `document.write` is not a covered sink.
- FP `server/safe_files.js:7` — path-traversal rule does not recognise `path.basename` + `startsWith` validation.

## Original-set residuals with revised rules (label-protocol effects)
- `sqli/pos_helper_builder.js`: now reported at the builder (line 2) instead of the labelled call (line 4) → counted as 1 FP + 1 FN.
- `supabase/pos_missing_rls.sql`: now reported by the new rule ID `rls-not-enabled`, label says `rls-disabled` → 1 FP + 1 FN.
- `eval/pos_settimeout_string.js`: `setTimeout(code, 100)` with a variable is intentionally not flagged (too many false positives with function references).

## Limitations
Both sets are small, synthetic and written by the rule author; the held-out set was written after seeing the original misses. The 90% recall target is met on the held-out set (30/33) but by a narrow margin and on a small sample: **this is not an estimate of real-world accuracy.**
