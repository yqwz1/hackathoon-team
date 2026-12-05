import os
import sys
import tempfile
import time
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.environ.setdefault("MANAA_DATA_DIR", tempfile.mkdtemp(prefix="manaa-test-"))
os.environ["ANTHROPIC_API_KEY"] = ""          # tests never call a real AI provider
os.environ.setdefault("OSV_ENABLED", "false")  # tests never call the network unless mocked
os.environ.setdefault("RATE_LIMIT_PER_MINUTE", "100000")
os.environ.setdefault("SCAN_RATE_LIMIT_PER_MINUTE", "100000")


@pytest.fixture(scope="session")
def client():
    from fastapi.testclient import TestClient
    from app.main import app
    return TestClient(app)


def new_session(client):
    return {"X-Session-Token": client.post("/api/session").json()["token"]}


def wait_scan(client, sid, headers, timeout=180):
    t0 = time.time()
    while time.time() - t0 < timeout:
        d = client.get(f"/api/scans/{sid}", headers=headers).json()
        if d["status"] in ("completed", "failed"):
            return d
        time.sleep(0.3)
    raise AssertionError("scan did not finish")


@pytest.fixture(scope="session")
def demo_scan(client):
    h = new_session(client)
    sid = client.post("/api/scans/demo/nakhla-market", headers=h).json()["id"]
    return h, wait_scan(client, sid, h)
