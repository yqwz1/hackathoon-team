# MANA'A evaluation — original set, revised rules (development set - NOT independent) (ruleset 2026.12.1)

Generated 2026-12-05T18:53:27+00:00 by `python3 eval/run_eval.py` on `eval/fixtures`.

Environment: Semgrep 1.188.0, secret engine detect-secrets 1.5.0, ruleset 2026.12.1, Python 3.13.18.

## Dataset

- 59 synthetic fixture files authored for evaluation, separate from the rule-development tests.
- 38 labelled code positives across 14 rules; 18 negative (safe-code) files.
- 5 labelled secret lines.

## Code rules (Semgrep + MANA'A ruleset)

| TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|
| 35 | 2 | 3 | 94.6% | 92.1% | 93.3% |

| Rule | TP | FP | FN | Precision | Recall |
|---|---|---|---|---|---|
| `manaa.auth.jwt-decode-without-verify` | 1 | 0 | 0 | 100.0% | 100.0% |
| `manaa.code-injection.eval-dynamic` | 2 | 0 | 1 | 100.0% | 66.7% |
| `manaa.command-injection.child-process-exec` | 4 | 0 | 0 | 100.0% | 100.0% |
| `manaa.cors.wildcard-origin` | 3 | 0 | 0 | 100.0% | 100.0% |
| `manaa.crypto.weak-hash-algorithm` | 3 | 0 | 0 | 100.0% | 100.0% |
| `manaa.open-redirect.request-input` | 3 | 0 | 0 | 100.0% | 100.0% |
| `manaa.path-traversal.fs-request-input` | 3 | 0 | 0 | 100.0% | 100.0% |
| `manaa.secrets.hardcoded-jwt-secret` | 3 | 0 | 0 | 100.0% | 100.0% |
| `manaa.sql-injection.string-built-query` | 4 | 1 | 1 | 80.0% | 80.0% |
| `manaa.supabase.policy-using-true` | 1 | 0 | 0 | 100.0% | 100.0% |
| `manaa.supabase.rls-disabled` | 1 | 0 | 1 | 100.0% | 50.0% |
| `manaa.supabase.rls-not-enabled` | 0 | 1 | 0 | 0.0% | n/a |
| `manaa.supabase.service-role-in-client` | 2 | 0 | 0 | 100.0% | 100.0% |
| `manaa.xss.dom-inner-html-assignment` | 3 | 0 | 0 | 100.0% | 100.0% |
| `manaa.xss.react-dangerously-set-inner-html` | 2 | 0 | 0 | 100.0% | 100.0% |

False negatives (missed):

- `eval/pos_settimeout_string.js:2` — manaa.code-injection.eval-dynamic
- `sqli/pos_helper_builder.js:4` — manaa.sql-injection.string-built-query
- `supabase/pos_missing_rls.sql:1` — manaa.supabase.rls-disabled

False positives:

- `sqli/pos_helper_builder.js:2` — manaa.sql-injection.string-built-query
- `supabase/pos_missing_rls.sql:1` — manaa.supabase.rls-not-enabled

## Secret detection

| TP | FP | FN | Precision | Recall | F1 |
|---|---|---|---|---|---|
| 4 | 0 | 1 | 100.0% | 80.0% | 88.9% |

Missed: secrets/pos_env_file.env:2. False positives: none.
Full secret values found in redacted evidence: 0.

## Latency

- Semgrep over the full fixture suite: median 2119 ms (runs: [3219, 2119, 2057, 2108, 2160]).
- Secret scan of fixtures: 414 ms.
- Full demo pipeline (Semgrep + secrets, OSV disabled): median 2146 ms (runs: [1876, 2184, 2146]).

## Remediation templates

- Template fixes attempted on true positives: 12.
- No longer detected by the original rule after rescan: 12; still detected: 0.
- Fixes that introduced a different finding in the same file: 0.
- "No longer detected" is a static result. Behavioural verification by defensive tests exists only for the controlled demo (see backend/tests/test_remediation.py).

## Limitations

- Small, synthetic dataset written by the same team that wrote the rules: these numbers show the rules behave as designed on known patterns and quantify known blind spots. They are **not** an estimate of real-world precision or recall.
- Line-level matching: a finding on a different line from the label counts as both a FP and a FN.
- Dependency (OSV) detection is not part of this benchmark because it depends on a live external database.
