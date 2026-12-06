# One-page PRD — MANA'A

## 1. Problem
AI-assisted builders ship JavaScript/TypeScript apps with security weaknesses (injection, exposed secrets, open Supabase access rules, vulnerable dependencies) that they cannot easily see, understand or fix. Evidence: Veracode found vulnerable output in 45% of AI coding tasks (2025), 38% in its Oct 2026 update; CVE-2025-48757 exposed data in AI-generated Supabase apps (see `01_PROBLEM_STATEMENT.md`).

## 2. Target user
Primary: "Sara", a student/indie founder building with AI tools, comfortable shipping a React + Supabase app, not a security specialist, prefers Arabic explanations (`05_USER_PERSONA.md`). Secondary: small-startup developers who want a fast, honest pre-launch check.

## 3. Goal and success metric
Goal: a first-time user goes from project to understood, fixed and re-verified findings without instructions.
Success metrics (MVP): (a) demo journey completed end-to-end without help — verified by the automated Playwright journey (41/41 checks, also run in CI against the production container); (b) on a held-out evaluation set, code-rule precision ≥ 90% and recall ≥ 90% (measured on 33 held-out cases: 96.8% / 90.9%; original 38-case benchmark: 100% / 81.6%); (c) every applied template fix is rescanned and its verification level shown (8/8 held-out and 12/12 original fixes no longer detected; 6/6 demo fixes pass a functional test, each with its stated manual follow-up); (d) zero secret values exposed in UI, API, patches or AI context (enforced by tests, including live Gitleaks in CI).

## 4. Three main MVP features
1. **Real security scanning** — Semgrep CE + MANA'A rules, Gitleaks/detect-secrets, OSV; coverage and scanner status always shown.
2. **Explainable AI security intelligence** — bilingual explanations grounded in CWE/OWASP; live Google Gemini assistant (free tier, demo data only) with grounding, validation and consent; Anthropic Claude optional; labelled knowledge-based fallback.
3. **Safe remediation and verification** — diff, approval, isolated copy, rescan, defensive tests, before/after, patch, Security Passport.

## 5. User flow
Landing → Start scan / Try demo → Progress → Overview → Findings → Finding detail → (Assistant) → Fix & verify → Rescan result → Security Passport. Diagram: `06_USER_FLOW.md`.

## 6. Out of scope
Languages beyond JS/TS/React/Node/Next/Supabase SQL; runtime or penetration testing; accounts and teams; Git provider integrations; writing to user repositories; pnpm lockfiles; cross-file taint analysis; formal certification.

## 7. Tools and constraints
Tools: React, TypeScript, Vite, Tailwind, React Flow, Recharts, FastAPI, Pydantic, Semgrep CE, Gitleaks, detect-secrets, OSV API, Google Gemini API (REST), Anthropic Claude SDK (optional), Docker, GitHub Actions, Playwright.
Constraints: never execute uploaded code; no secrets to AI; uploads off by default on public deployments; no paid services required (AI optional); hackathon timeline; static analysis limits are stated in-product.
