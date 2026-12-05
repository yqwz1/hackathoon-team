# syntax=docker/dockerfile:1
# MANA'A — single service: FastAPI API + built React front-end + scanners.

# ---------- front-end build
FROM node:22-bookworm-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ---------- runtime
FROM python:3.13-slim-bookworm AS runtime
ARG GITLEAKS_VERSION=8.21.2
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 \
    MANAA_DATA_DIR=/tmp/manaa-data MANAA_FRONTEND_DIST=/app/frontend/dist \
    PUBLIC_UPLOADS_ENABLED=false SEMGREP_SEND_METRICS=off
# Node.js is needed only to run MANA'A's own reviewed defensive tests against the controlled demo.
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl nodejs \
 && rm -rf /var/lib/apt/lists/*
# Gitleaks release binary, verified against the release's published checksums file.
RUN set -eux; cd /tmp; \
    base="https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}"; \
    curl -fsSLO "$base/gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz"; \
    curl -fsSLO "$base/gitleaks_${GITLEAKS_VERSION}_checksums.txt"; \
    grep " gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz\$" "gitleaks_${GITLEAKS_VERSION}_checksums.txt" | sha256sum -c -; \
    tar -xzf "gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz" gitleaks; install -m 0755 gitleaks /usr/local/bin/gitleaks; \
    rm -f gitleaks*; gitleaks version
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install -r backend/requirements.txt && semgrep --version
COPY backend/app backend/app
COPY backend/rules backend/rules
COPY demo demo
COPY --from=web /web/dist frontend/dist
RUN useradd --system --uid 10001 --home-dir /tmp/manaa-home manaa && mkdir -p /tmp/manaa-data && chown manaa /tmp/manaa-data
USER manaa
WORKDIR /app/backend
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD curl -fsS http://127.0.0.1:8000/api/health || exit 1
# Only trust X-Forwarded-For from addresses listed in FORWARDED_ALLOW_IPS (set it to your platform's proxy range).
ENV FORWARDED_ALLOW_IPS=127.0.0.1
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips=\"$FORWARDED_ALLOW_IPS\" --no-server-header"]
