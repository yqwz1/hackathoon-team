# Deployment guide

MANA'A ships as one Docker image (API + UI + Semgrep + Gitleaks + Node.js for demo verification).

## Build and run locally
```bash
docker build -t manaa .
docker run --rm -p 8000:8000 --env-file .env manaa      # .env based on .env.example
curl http://127.0.0.1:8000/api/health
```
Open http://127.0.0.1:8000.

## Without Docker
```bash
pip install -r backend/requirements.txt
(cd frontend && npm ci && npm run build)
cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Gitleaks is optional locally; without it, detect-secrets is used and the UI says so.

## Environment variables
See `.env.example`. Important:
- `ANTHROPIC_API_KEY` — optional; enables generative answers. Keep it server-side (platform secret store).
- `ANTHROPIC_MODEL` — default `claude-sonnet-5-5`.
- `PUBLIC_UPLOADS_ENABLED` — keep `false` for public deployments (demo only).
- `RETENTION_MINUTES`, `RATE_LIMIT_PER_MINUTE`, `SCAN_RATE_LIMIT_PER_MINUTE`, `SCAN_TIMEOUT_SECONDS`, upload limits.
- `PORT` — honoured by the container command (many PaaS platforms set it).

## Hosting (any container platform)
Any service that runs a Docker image with ≥1 GB RAM works (Semgrep needs memory). Steps:
1. Connect the GitHub repository, or push the image to a registry.
2. Set the environment variables above as platform secrets.
3. Health check path: `/api/health`.
4. Run a single instance (scan state is in memory; multiple instances would need sticky sessions or a shared store).
5. Verify: `/api/health` returns `"status":"ok"`, then run the demo journey (`python e2e/test_e2e.py https://<your-url>`).

## Deletion
Users can delete a scan from its overview (`DELETE /api/scans/{id}`). All data is also purged after `RETENTION_MINUTES` and on restart. Uploaded ZIPs are deleted immediately after extraction.

## One-step deployment on Render (prepared, not performed)
`render.yaml` is a Render Blueprint for this repository (Docker runtime, health check `/api/health`, uploads off, API key entered in the Render dashboard — never committed).
1. In Render: **New → Blueprint**, select `yqwz1/hackathoon-team`, branch `feature/manaa-mvp`.
2. Optionally set `ANTHROPIC_API_KEY` in the service's Environment tab.
3. After the first deploy, open `https://<service>.onrender.com/api/health`, then run `python e2e/test_e2e.py https://<service>.onrender.com`.
The Blueprint uses the free plan; Semgrep may need more memory than a free instance provides. If scans fail with out-of-memory errors, choose a ≥1 GB plan — that is a cost decision for the owner. Railway (auto-detects the `Dockerfile`) works the same way.

## Status in this submission
- **Docker image:** built and run in GitHub Actions (`docker` job) — health check, Gitleaks present, canary API key not exposed by any endpoint, no Swagger/OpenAPI served, and the full Playwright journey (41/41) passes against the production container with a 2 GB memory limit.
- **Public deployment:** not performed. No hosting account or credentials were available to this session, and no paid service was purchased. There is **no verified public URL**.
