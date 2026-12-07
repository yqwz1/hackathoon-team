# Product development (Vibe Coding and AI agent)

## Try it

| | |
|---|---|
| **Live app** | https://manaa-d9d9e.containers.snapdeploy.app |
| **Source code** | https://github.com/yqwz1/hackathoon-team (public, branch `feature/manaa-mvp`) |
| **How to try** | Open the link → *Start security scan* → *Scan this project* (Nakhla Market demo) → open a finding → *MANA'A Intelligence* → *Fix & verify* |
| **Demo video** | `MANAA-App-Demo.mp4` in this folder: a 35-second recording of the live site on 8 Dec 2026 (scan, findings, live Gemini answer, fix and verify, Security Passport) |
| **Note** | Free hosting: after a period without visits the first request shows a "container is sleeping" page for about 60 to 90 seconds, then the app loads. Uploading your own project is switched off on the public site; the bundled demo projects are always available. |

## How it was built: Vibe Coding
The team described what MANA'A should do in plain language (problem, user, the three MVP features, safety rules, the identity) and an AI coding agent wrote the code, tests and documentation: **Claude by Anthropic**, working in a Claude Code environment. The team directed every step, reviewed the results and approved each change. All 46 commits in the repository carry the agent's co-author line, so the history is an honest record of the AI-built work. Work started in the repository on 5 Dec 2026.

The rule from the organiser's guide held: *the AI only builds what you can describe clearly*. The one-page PRD, the user flow and the identity were written first, and the build followed them.

## What was built
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Flow, Recharts. Twelve screens in English and Arabic with full right-to-left support, desktop and mobile.
- **Backend:** FastAPI and Pydantic, one container serving the API and the web app.
- **Security engines:** Semgrep CE 1.188.0 with 14 MANA'A rules, an SQL Row Level Security check, Gitleaks and detect-secrets, OSV.dev dependency advisories.
- **Remediation:** reviewed fix templates, diff and approval, isolated working copy, rescan, defensive functional tests on the demo, patch export, printable Security Passport.
- **Deployment:** Docker image built and published by GitHub Actions (ARM64), running on SnapDeploy's free plan (512 MB, 0.25 vCPU).

## The AI agent inside the app: MANA'A Intelligence
- **Role:** an in-app assistant that explains the scan's real findings in plain Arabic or English, ranks what to fix first, and states what the evidence cannot show.
- **Model:** Google Gemini `gemini-3.1-flash-lite` on the free tier, through the official API. Anthropic Claude is an optional alternative provider.
- **Instructions and limits:** answers are grounded in the scan's findings and MANA'A's CWE/OWASP knowledge base; output must match a JSON schema and may only cite finding IDs that exist; secrets are redacted and never sent; nothing is sent without the user's consent; daily and per-session request budgets.
- **Example:** the user asks *"Explain F-001 in plain language. What is the business impact?"*. The agent answers that a Supabase service-role key is referenced in client-side code (`src/client/lib/supabase.js`, line 7), lists the evidence, the risks and what cannot be known, and cites CWE-284 and OWASP A01:2021. Screenshot below, captured on the live site on 8 Dec 2026.
- **Honest fallback:** if Gemini is unavailable (for example Google returns HTTP 503 when overloaded), the app answers from its knowledge base and labels that answer as rule-based, never as generative AI.

![Live Gemini answer in MANA'A Intelligence, production, 8 Dec 2026](../assets/gemini-live-8dec-en.jpg)

## Testing (live results, reported separately from mocked tests)
| Check | Result |
|---|---|
| Browser journey on the deployed ARM64 image (512 MB / 0.25 vCPU) | 56/56 passed, peak 264 MiB |
| User-acceptance suite (English and Arabic, desktop and mobile, slow and interrupted network, refresh, review workflow) | 33/33 passed |
| Rule evaluation, held-out set written before the rule revision (33 positives) | precision 96.8%, recall 90.9%, F1 93.8 |
| Template fixes cleared on rescan | 8/8 (held-out), 12/12 (original set) |
| Live Gemini tests in CI, 7 Dec 2026 | 12/12 in the morning run; 7/12 in a later run where 5 hit temporary Google overload errors (HTTP 503) |
| Live Gemini on production | unavailable (HTTP 503) on the afternoon of 7 Dec; working again on 8 Dec 2026 (screenshot above) |
| Mocked AI tests (no network) | 23, reported separately |

Evaluation sets are synthetic and written by the rule author; they are not a real-world accuracy claim. Static analysis cannot prove an app is secure, and MANA'A says so in the product.

## More detail
Technical architecture, AI and engine methodology and the full test report are in the optional supporting folder (07).
