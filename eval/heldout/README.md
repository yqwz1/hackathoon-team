# Held-out evaluation set (frozen before ruleset 2026.12.1)

Purpose: evaluate rule revisions made after the original benchmark (`eval/fixtures`, results frozen in
`eval/results/original-2026.12.0/`). The original set was used to *diagnose* misses, so it is no longer an
independent test of revised rules. This set was written and committed to Git **before** any rule change
(see `git log -- eval/heldout`), so it is held out from rule development.

Protocol (pre-registered):
- A line ending in `// EXPECT <rule-id>` or `-- EXPECT <rule-id>` is a labelled positive for that rule on that line.
- A finding with the same rule on the same line is a true positive; any other finding is a false positive;
  an unmatched label is a false negative.
- Files named `safe*` and unlabelled lines are negatives.
- `hard/` contains cases that intra-file static rules are not expected to catch (cross-file data flow, aliasing,
  wrapper functions). They are kept in the score to show real limits.
- Labels for `manaa.supabase.rls-not-enabled` pre-register a planned rule (table created without RLS being
  enabled anywhere); it did not exist when the labels were written.

Limitation: written by the same author as the rules, after seeing the original misses. It is a sanity check
for overfitting, not an estimate of real-world accuracy.
