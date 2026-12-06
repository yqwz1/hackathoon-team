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

## Live deployment: SnapDeploy free tier (no payment details)
**URL:** https://manaa-d9d9e.containers.snapdeploy.app · deployed 5 Dec 2026 · plan: Free (Small, 512 MB / 0.25 vCPU, auto-sleep after 15 min idle, 60–90 s wake, 100 h/month, 5 deploys per 12 h). No card was added; the "Always-On" and larger sizes were not selected.

How it was deployed (no GitHub access granted to the host):
1. `publish-arm64.yml` builds `Dockerfile.arm64` (official `semgrep/semgrep:1.188.0` base, Gitleaks 8.21.2 checksum-verified, non-root uid 10001) on an ARM64 runner, runs the full browser E2E inside a container limited to 512 MB / 0.25 vCPU, checks OOMKilled=false, then pushes the public image `ghcr.io/yqwz1/hackathoon-team:latest-arm64` (and an immutable `arm64-<sha7>` tag).
2. SnapDeploy → Deploy → **Run a Docker image** → image `ghcr.io/yqwz1/hackathoon-team`, tag `latest-arm64`, container `manaa`, port `8000`, size **Small (free)**.
3. Environment: `FORWARDED_ALLOW_IPS=*` (behind the platform proxy, so rate limits see the client IP) and `SCAN_TIMEOUT_SECONDS=240`. The image itself sets `PUBLIC_UPLOADS_ENABLED=false`, `SCAN_SEQUENTIAL=true` and `MAX_CONCURRENT_SCANS=1` (one Semgrep-backed scan or fix rescan at a time; others wait as “queued”). The limit was added after the UAT suite showed that overlapping scans could trigger the out-of-memory killer at 512 MB.
4. To ship a new version: push to `feature/manaa-mvp`, wait for `publish-arm64` to go green, then run the **SnapDeploy update (non-destructive)** workflow (`.github/workflows/snapdeploy-update.yml`) with `mode=restart`. It uses the repository secret `SNAPDEPLOY_TOKEN` (a SnapDeploy personal access token with the *deploy* scope; such tokens cannot delete anything) to start the container if it is asleep and call `POST /api/mobile/containers/{id}/restart`, which re-pulls `latest-arm64`, then prints `/api/health` and `/api/ai/status` from the public URL. A restart counts as one of the 5 free deploys per 12 h.
   - What does **not** update an image-name container (verified 6–7 Dec 2026): dashboard *Wake Up*, *Stop/Start*, env-var saves (all restart the previously pulled image); deploying again under the same name ("Name already in use"); and `POST /api/mobile/deploy/image/new-version` (409 `NOT_AN_UPLOAD_CONTAINER` — only for containers created from an uploaded file). `mode=inspect` is read-only.
   - **Rollback:** every build also has an immutable tag. Retag the known-good image as `latest-arm64` (e.g. `docker buildx imagetools create -t ghcr.io/yqwz1/hackathoon-team:latest-arm64 ghcr.io/yqwz1/hackathoon-team:arm64-7810697`, or re-run `publish-arm64` on that commit) and run the workflow with `mode=restart`. Image before the Gemini release: `arm64-d715115`; first Gemini release in production: `arm64-7810697`; current: `latest-arm64` built from the head of `feature/manaa-mvp`.

Acceptable use: SnapDeploy's terms prohibit network abuse and unauthorised port scanning; MANA'A only performs static analysis of its own bundled demo code (uploads disabled) plus HTTPS lookups to the OSV API, which is permitted outbound traffic.

Verification: `python e2e/verify_production.py <URL>` (also the `Verify production` workflow) wakes the container and checks health, engines, headers, disabled uploads, session isolation, a full demo scan with all four scanners, report, architecture map and assistant fallback. The host's Cloudflare edge injects a bot-challenge script and throttles headless Chrome from datacenter IPs, so the browser E2E against the public host is informational; the same image passes the full browser suite under 512 MB in CI, and the full user flow was verified manually in a real browser.

## Render / Railway (not used)
`render.yaml` remains as a Blueprint for owners who have a card on file with Render. On 5 Dec 2026 Render's free plan returned *402 Payment information is required*, and Railway offered only the paid Hobby plan, so neither was used.

## Activating generative AI with Google Gemini (free tier — the key is entered only by the owner)
Where the key may be entered (and nowhere else — never in chat, code, Git, Dockerfiles or screenshots):
1. **Create the key:** https://aistudio.google.com/api-keys → *Create API key* → project **manaa-hackathon** (AI Studio shows
   *Free tier*; do **not** click *Set up billing*).
2. **Production:** https://snapdeploy.dev → Containers → `manaa-d9d9e` → Settings → Environment variables:
   `GEMINI_API_KEY` = the key, `AI_PROVIDER=gemini`, `GEMINI_MODEL=gemini-3.1-flash-lite`, `AI_ENABLED=true`, `AI_DEMO_ONLY=true` → Save.
3. **CI live tests:** https://github.com/yqwz1/hackathoon-team/settings/secrets/actions/new → Name `GEMINI_API_KEY`.
   The `live-integrations` job then runs `backend/tests/live/test_live_gemini.py` and prints the recorded evidence (never the key).
4. Limits (env): `AI_SESSION_REQUEST_LIMIT=25`, `AI_RPM_LIMIT=8`, `AI_DAILY_REQUEST_LIMIT=200`, `AI_CONCURRENCY=2`,
   `AI_MAX_OUTPUT_TOKENS=1200`, `AI_TIMEOUT_SECONDS=25`, `AI_DEMO_ONLY=true`. Keep them below the free-tier limits shown in
   AI Studio → Rate Limit for the project.

Anthropic Claude remains supported: `AI_PROVIDER=anthropic` + `ANTHROPIC_API_KEY` (same locations).

## Status in this submission
- **Public deployment:** live on SnapDeploy free tier (above). Production checks 26/26 (see `docs/11_TEST_REPORT.md`); live Gemini verified in English and Arabic on 7 Dec 2026 (`docs/19_GEMINI_INTEGRATION_REPORT.md`).
- **Memory:** idle 84 MB of 512 MB on SnapDeploy; peak 252 MiB during the full browser suite in the 512 MB / 0.25 vCPU CI container; OOMKilled=false.
- **Cold start:** the free tier sleeps after 15 idle minutes; the first visitor sees SnapDeploy's wake page for 60–90 s. Open the URL a couple of minutes before a live demo.
- **Generative AI:** live — Google Gemini `gemini-3.1-flash-lite`, free tier, billing not enabled; demo data only, consent required, 8/min · 200/day · 25 per session. Anthropic Claude is optional and not configured.
