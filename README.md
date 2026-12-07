# MANA'A · مناعة


**Team (فريق العمل):** Aseel Sami Melebari (أصيل سامي مليباري), Wahib Walaa Mohammed (وهيب ولاء محمد), Ahmed Ashraf Bakhsh (أحمد أشرف بخش). Live: https://manaa-d9d9e.containers.snapdeploy.app

**Live demo:** https://manaa-d9d9e.containers.snapdeploy.app (free tier — the first visit after 15 idle minutes shows a 60–90 s wake page).

**Public demo scope:** two bundled demonstration projects; external uploads are disabled on the public deployment for security; the assistant is live generative AI (Google Gemini `gemini-3.1-flash-lite`, free tier) on demo data only, with consent and usage limits. Context-dependent findings can be reviewed by a person (decision + reason, labelled as a human decision).

**Build with AI. Launch with Confidence.** — ابنِ بالذكاء، وأطلق بثقة.

MANA'A is an evidence-based code security assistant for people who build JavaScript/TypeScript apps with AI help. It scans a project with deterministic open-source engines, explains each finding in plain English or Arabic, and helps you apply a reviewed fix to an isolated copy, rescan it, and see exactly how strongly the fix was verified.

MANA'A is **not** a certification authority. A clean scan does not prove an application is secure.

Built for the NAMKKEN AI Hackathon 2026.

## What it does

| Capability | How it works |
|---|---|
| Real security scanning | Semgrep CE with a pinned MANA'A ruleset (14 rules, JS/TS/React/Node/Next + Supabase SQL); Gitleaks for secrets (detect-secrets fallback); OSV.dev for exact lockfile versions |
| Explainable intelligence | Curated CWE/OWASP knowledge base in EN/AR; live Gemini assistant (free tier; Anthropic Claude optional) with schema-validated, grounded output that is rejected if it references nonexistent findings or invented sources; labelled knowledge-based fallback when the model is unavailable — see `docs/19_GEMINI_INTEGRATION_REPORT.md` |
| Safe remediation and verification | Reviewed fix templates (and optional AI proposals) shown as diffs, applied only after approval to an isolated working copy, rescanned, and — in the controlled demo — checked by specific defensive tests |

Twelve screens: landing, start/upload, progress, overview, findings, finding detail, architecture map, MANA'A Intelligence, fix & verify, security passport (print to PDF), methodology, privacy.

## Quick start

```bash
# Backend (Python 3.13)
pip install -r backend/requirements-dev.txt
# Front-end (Node 22)
cd frontend && npm ci && npm run build && cd ..
# Run (serves API + UI on :8000)
cd backend && uvicorn app.main:app --port 8000
```

Open http://127.0.0.1:8000 and choose **Try interactive demo**.

With Docker: `docker build -t manaa . && docker run -p 8000:8000 manaa` (see `docs/13_DEPLOYMENT_GUIDE.md`).

## Configuration

Copy `.env.example`. Everything works without `ANTHROPIC_API_KEY`; the assistant then answers from the knowledge base and says so. `PUBLIC_UPLOADS_ENABLED` defaults to `false`, so public deployments serve only the controlled demo.

## Tests and evaluation

```bash
semgrep --test --metrics=off --config backend/rules backend/rules/tests   # rule-development tests
cd backend && python -m pytest -q                                          # 68 backend tests (+9 live, CI)
python eval/run_eval.py                                                    # benchmark -> eval/results/
python e2e/test_e2e.py http://127.0.0.1:8000                               # Playwright journey (server running)
```

Latest measured results are in `docs/11_TEST_REPORT.md` and `docs/12_BENCHMARK_RESULTS.md`.

## Repository layout

```
backend/   FastAPI app, scanners, remediation, AI, rules, tests
frontend/  React + TypeScript + Vite + Tailwind UI (EN/AR, RTL)
demo/      Controlled demo: fictional vulnerable + corrected projects, defensive tests
eval/      Evaluation fixtures, ground truth, runner, results
e2e/       Playwright end-to-end test
docs/      Hackathon documentation (problem, PRD, architecture, threat model, …)
deliverables/  Screenshots, deck, video, sample passport
```

## Safety notes

The `demo/` projects contain deliberately insecure code and **synthetic** credentials so the scanners have something real to find. They are not runnable services and must never be deployed.
