# Demo script (≈ 4 minutes)

**Setup:** deployed URL or `uvicorn` locally; English UI; optionally an `ANTHROPIC_API_KEY` to show live AI.

1. **Landing (20 s).** "AI builds apps fast; ~4 in 10 AI coding tasks still produce vulnerable code (Veracode, Oct 2026). MANA'A finds, explains and safely fixes those issues." Point to the hero: a real finding from the demo project turning into its fix. Scroll to "What MANA'A checks today": only tested rules are listed.
2. **Try interactive demo (20 s).** Click it. The progress screen shows real pipeline stages. Mention: fictional shop, synthetic credentials, real engines, nothing pre-recorded.
3. **Overview (30 s).** Read the first sentence aloud — it is written for non-technical users. Files analysed, findings by severity, engine versions and status; open "What do these labels mean?". Point at the dependency row: if OSV is unreachable, MANA'A says "not assessed" instead of pretending. "No single score — counts, evidence and coverage."
4. **Findings → SQL injection (40 s).** Open F-002. Evidence line, CWE-89, OWASP A03. Toggle "Plain language" / "Technical". Note the evidence level "Potential weakness": MANA'A does not claim it is proven. Compare with the weak-hash finding, "Independently verified", because a reviewed test demonstrated it on the demo code.
5. **Architecture map (20 s).** Click `products.js`: why it is classified as an API route, which findings live there; solid = confirmed imports, dashed = inferred.
6. **MANA'A Intelligence (30 s).** Ask "What should I fix first?" Show the mode label (AI or rule-based). If AI: tick the consent box to share snippets; mention that answers mentioning nonexistent findings are rejected.
7. **Fix & verify (50 s).** Choose "Weak hash algorithm". Review the diff and the note about passwords. Approve → rescan → "Functional test passed" with the test output, plus "Still to do by hand" (SHA-256 is not a password hash). Then fix one JWT secret: "Functional test failed" (the second literal is still present) — fix the other and both pass. Show before/after bars and download the patch.
8. **Switch to Arabic (15 s).** Whole UI mirrors to RTL.
9. **Security Passport (15 s).** Fingerprint, engine versions, remediation evidence, disclaimer "not a formal certification". Print to PDF.

**Close:** "Build with AI. Launch with Confidence." — ابنِ بالذكاء، وأطلق بثقة.
