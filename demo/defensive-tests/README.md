# Defensive verification tests (internal, reviewed)

Executed by MANA'A **only** against the working copy of the controlled demo project
(derived from `demo/shopfront-vulnerable` plus MANA'A's own fix templates). Uploaded user code is
never executed. Each script takes the working-copy root as its only argument, prints a one-line
result, and exits 0 on pass / 1 on fail. No network, no file writes.
