# Competitor analysis

Only claims verified against the cited public pages (accessed December 2026) are included. Pricing and plans change often; check the sources.

| Product | What it offers (verified) | Gap MANA'A targets |
|---|---|---|
| **GitHub code scanning + Copilot Autofix** | LLM-generated fix suggestions for CodeQL alerts; free on public repositories, and on private repositories with a GitHub Code Security licence ([GitHub Docs](https://docs.github.com/en/code-security/concepts/code-scanning/copilot-autofix-for-code-scanning)). | Requires a GitHub repository with CodeQL code scanning; aimed at developers already using GitHub security features. |
| **Snyk Code (DeepCode AI)** | Developer-focused SAST with AI fixes; the Snyk Code free plan exists alongside paid tiers ([Snyk blog](https://snyk.io/blog/snyk-code-now-available-free-sast), [Snyk Code](https://snyk.io/products/snyk-code/)). | A broad commercial platform; AI fixes and higher volumes sit on paid tiers; aimed at professional teams. |
| **Semgrep (CE + AppSec Platform)** | Semgrep CE is an open-source SAST engine with community rules ([Semgrep CE](https://semgrep.dev/products/community-edition)). Semgrep Assistant adds AI triage and remediation and requires the Semgrep AppSec Platform ([docs](https://semgrep.dev/docs/semgrep-assistant/overview)). | The CLI is for developers; the AI layer is a platform feature. MANA'A *uses* Semgrep CE as its engine and adds a guided, bilingual, verify-after-fix journey. |

## MANA'A's differentiation

1. **Built for AI-assisted builders**, not only security teams: plain-language explanations, a first-run guided journey, no setup.
2. **Arabic and English** with full RTL support across the product (we did not verify competitors' language support, so we make no comparative claim).
3. **Honest verification levels**: fix suggested → fix applied → no longer detected → functional test passed (or still detected / functional test failed), plus a separate evidence scale that never upgrades scanner agreement into "verified". No single security score.
4. **Grounded AI**: the assistant may only reference findings that exist; output is schema-validated; snippets require per-request consent; secrets are never sent.
5. **Supabase-aware rules** (RLS disabled, `USING (true)` policies, service-role keys in client code) — the pattern behind CVE-2025-48757.

## Where competitors are stronger (honestly)

Mature engines with cross-file data-flow analysis, far broader language and rule coverage, IDE/CI integrations, and enterprise support. MANA'A is a focused MVP and does not compete on breadth.
