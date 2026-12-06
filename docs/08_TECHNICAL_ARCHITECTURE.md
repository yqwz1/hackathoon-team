# Technical architecture

Single deployable service: FastAPI serves the JSON API under `/api` and the built React app for every other path.

```mermaid
flowchart TB
  subgraph Browser
    UI[React + TS + Vite + Tailwind<br/>React Flow, Recharts<br/>EN/AR, RTL]
  end
  subgraph Service[FastAPI service]
    API[API + session isolation<br/>rate limits, CSP, validation]
    ARC[Safe ZIP extraction]
    PIPE[Pipeline orchestrator]
    NORM[Normaliser + de-dup + IDs]
    MAP[Architecture map builder]
    REM[Remediation engine<br/>templates, AI proposals, diffs]
    VER[Verification<br/>rescan + defensive tests demo only]
    AI[MANA'A Intelligence<br/>retrieval → grounded prompt → schema + ID/source validation<br/>consent, demo-only, redaction, usage limits, fallback]
    KB[(CWE / OWASP knowledge base EN/AR)]
    WS[(Per-scan workspaces<br/>original/ + working/<br/>deleted after retention)]
  end
  SG[Semgrep CE + MANA'A rules]
  GL[Gitleaks / detect-secrets]
  OSV[(api.osv.dev)]
  GM[(Google Gemini API<br/>gemini-3.1-flash-lite, free tier)]
  CL[(Anthropic Claude API<br/>optional)]
  UI -->|X-Session-Token| API
  API --> ARC --> WS
  API --> PIPE --> SG & GL
  PIPE --> OSV
  PIPE --> NORM --> MAP
  API --> REM --> WS
  REM --> VER --> SG
  API --> AI --> KB
  AI -. with consent: sanitised question, finding metadata, retrieved KB entries .-> GM
  AI -. optional alternative .-> CL
```

## Components (backend/app)
| Module | Responsibility |
|---|---|
| `archive.py` | ZIP validation: traversal, symlinks, bombs (total/per-file/ratio, streamed byte counting), entry count, duplicates, encrypted entries, scanner-suppression files dropped |
| `scanners/common.py` | Subprocess with argument lists only, minimal env (no credentials), CPU/file-size rlimits, process-group kill on timeout; secret redaction |
| `scanners/semgrep_scanner.py` | Semgrep CE, local pinned rules, `--metrics=off`, controlled `.semgrepignore` |
| `scanners/secrets_scanner.py` | Gitleaks (`--redact`), detect-secrets fallback; raw report deleted immediately |
| `scanners/deps_scanner.py` | package-lock v1–v3 and yarn.lock parsing; OSV `querybatch` + `vulns/{id}` at fixed URLs; unavailability reported |
| `pipeline.py` | Parallel engines, normalisation, cross-engine corroboration (→ "confirmed"), stable IDs |
| `architecture.py` | Components from real files; confirmed import edges; labelled inferred edges |
| `remediation.py` / `service.py` | Hash-bound proposals, approval, isolated working copy, rescan, sibling re-verification, patch, comparison |
| `verification.py` | Node.js defensive tests for the internal demo only |
| `ai.py` | Provider abstraction (Anthropic), tool-use JSON schema, Pydantic validation, nonexistent-ID rejection, rule-based fallback |
| `main.py` | Routes, session dependency, rate limiting, security headers, SPA serving |

## Data model
`Finding` (see `models.py`): id, engine, rule_id, category, severity, confidence, file, line, redacted evidence, CWE, OWASP, evidence status (`tool_reported | potential_weakness | confirmed | not_assessed | fixed_rechecked`), remediation status (`suggested | applied | not_detected_after_fix | verified_by_test | verification_failed | manual_review`), dependency fields.

## API (all under `/api`, all scan routes require `X-Session-Token`)
`GET health`, `GET config`, `POST session`, `GET demo/projects`, `POST scans/demo/{id}`, `POST scans/upload`, `GET scans`, `GET|DELETE scans/{id}`, `GET scans/{id}/findings/{fid}`, `GET scans/{id}/architecture`, `POST scans/{id}/assistant`, `GET scans/{id}/findings/{fid}/remediation`, `POST scans/{id}/findings/{fid}/ai-proposal`, `POST scans/{id}/apply`, `GET scans/{id}/comparison`, `GET scans/{id}/patch`, `GET scans/{id}/report`.

## Storage
In-memory scan registry + per-scan temp directories. No database by design (no retention beyond `RETENTION_MINUTES`; restart clears all). Horizontal scaling would need a shared store and sticky sessions — out of scope for the MVP.
