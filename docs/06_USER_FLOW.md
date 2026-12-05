# User flow

```mermaid
flowchart LR
  L[Landing] -->|Start security scan| S[Start: demo or upload]
  L -->|Try interactive demo| P
  S -->|Scan demo / upload .zip| P[Scan progress]
  P --> D[Security overview]
  D --> F[Findings explorer]
  F --> FD[Finding detail]
  FD -->|Ask the assistant| A[MANA'A Intelligence]
  FD -->|Review fix| R[Fix & verify]
  R -->|Approve| RS[Apply to working copy + rescan + defensive test]
  RS --> R
  D --> M[Architecture map]
  M --> FD
  R --> PP[Security passport / print PDF]
  D --> PP
```

Key decisions on each step:
- **Start:** the controlled demo is always available; uploads only when `PUBLIC_UPLOADS_ENABLED=true`.
- **Progress:** six real pipeline stages, polled from the server.
- **Fix & verify:** nothing is changed without explicit approval; proposals are bound to the file's hash, so stale proposals are refused.
- **Passport:** includes source fingerprint, engine versions, ruleset version, coverage limits and a non-certification disclaimer.
