# MANA'A evaluation — held-out set, original rules (baseline) (ruleset 2026.12.0)

Generated 2026-12-05T18:54:17+00:00 by `python3 eval/run_eval.py` on `eval/heldout/fixtures`.

Environment: Semgrep 1.188.0, secret engine n/a , ruleset 2026.12.0, Python 3.13.18.

## Dataset

- 46 synthetic fixture files authored for evaluation, separate from the rule-development tests.
- 33 labelled code positives across 15 rules; 0 negative (safe-code) files.
- 0 labelled secret lines.

## Code rules (Semgrep + MANA'A ruleset)

| TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|
| 23 | 1 | 10 | 95.8% | 69.7% | 80.7% |

| Rule | TP | FP | FN | Precision | Recall |
|---|---|---|---|---|---|
| `manaa.auth.jwt-decode-without-verify` | 1 | 0 | 0 | 100.0% | 100.0% |
| `manaa.code-injection.eval-dynamic` | 2 | 0 | 1 | 100.0% | 66.7% |
| `manaa.command-injection.child-process-exec` | 2 | 0 | 2 | 100.0% | 50.0% |
| `manaa.cors.wildcard-origin` | 2 | 0 | 0 | 100.0% | 100.0% |
| `manaa.crypto.weak-hash-algorithm` | 2 | 0 | 0 | 100.0% | 100.0% |
| `manaa.open-redirect.request-input` | 1 | 0 | 2 | 100.0% | 33.3% |
| `manaa.path-traversal.fs-request-input` | 2 | 1 | 0 | 66.7% | 100.0% |
| `manaa.secrets.hardcoded-jwt-secret` | 2 | 0 | 0 | 100.0% | 100.0% |
| `manaa.sql-injection.string-built-query` | 3 | 0 | 2 | 100.0% | 60.0% |
| `manaa.supabase.policy-using-true` | 1 | 0 | 0 | 100.0% | 100.0% |
| `manaa.supabase.rls-disabled` | 1 | 0 | 0 | 100.0% | 100.0% |
| `manaa.supabase.rls-not-enabled` | 0 | 0 | 1 | n/a | 0.0% |
| `manaa.supabase.service-role-in-client` | 2 | 0 | 0 | 100.0% | 100.0% |
| `manaa.xss.dom-inner-html-assignment` | 1 | 0 | 2 | 100.0% | 33.3% |
| `manaa.xss.react-dangerously-set-inner-html` | 1 | 0 | 0 | 100.0% | 100.0% |

False negatives (missed):

- `api/reports.js:4` — manaa.sql-injection.string-built-query
- `api/search_service.ts:3` — manaa.sql-injection.string-built-query
- `db/migrations/0003_audit.sql:1` — manaa.supabase.rls-not-enabled
- `hard/alias_exec.js:2` — manaa.command-injection.child-process-exec
- `hard/wrapped_redirect.js:2` — manaa.open-redirect.request-input
- `server/lint_runner.js:3` — manaa.command-injection.child-process-exec
- `server/login_redirect.ts:3` — manaa.open-redirect.request-input
- `web/delayed.js:2` — manaa.code-injection.eval-dynamic
- `web/widgets/legacy.js:2` — manaa.xss.dom-inner-html-assignment
- `web/widgets/notify.js:2` — manaa.xss.dom-inner-html-assignment

False positives:

- `server/safe_files.js:7` — manaa.path-traversal.fs-request-input

## Secret detection

| TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|
| 0 | 0 | 0 | n/a | n/a | n/a |

Missed: none. False positives: none.
Full secret values found in redacted evidence: 0.

## Latency

- Semgrep over the full fixture suite: median 2089 ms (runs: [3326, 1964, 2089, 2299, 2036]).
- Secret scan of fixtures: 0 ms.
- Full demo pipeline (Semgrep + secrets, OSV disabled): median 1917 ms (runs: [1989, 1917, 1783]).

## Remediation templates

- Template fixes attempted on true positives: 8.
- No longer detected by the original rule after rescan: 8; still detected: 0.
- Fixes that introduced a different finding in the same file: 0.
- "No longer detected" is a static result. Behavioural verification by defensive tests exists only for the controlled demo (see backend/tests/test_remediation.py).

## Limitations

- Small, synthetic dataset written by the same team that wrote the rules: these numbers show the rules behave as designed on known patterns and quantify known blind spots. They are **not** an estimate of real-world precision or recall.
- Line-level matching: a finding on a different line from the label counts as both a FP and a FN.
- Dependency (OSV) detection is not part of this benchmark because it depends on a live external database.
