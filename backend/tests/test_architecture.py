"""Architecture map is evidence-based: only real files, resolvable imports, labelled inferred edges."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_map_nodes_are_real_files(client, demo_scan):
    h, d = demo_scan
    m = client.get(f"/api/scans/{d['id']}/architecture", headers=h).json()
    fixture = ROOT / "demo/shopfront-vulnerable"
    ids = {n["id"] for n in m["nodes"]}
    assert all((fixture / i).is_file() for i in ids)
    for e in m["edges"]:
        assert e["source"] in ids and e["target"] in ids and e["evidence"]
        assert e["confirmed"] == (e["type"] != "inferred")
    kinds = {n["id"]: n["kind"] for n in m["nodes"]}
    assert kinds["supabase/migrations/001_init.sql"] == "database"
    assert kinds["src/server/routes/products.js"] == "api"
    assert kinds["src/server/utils/tokens.js"] == "auth"
    assert {"src/server/index.js", "src/server/routes/products.js"} <= {e["source"] for e in m["edges"]} | {e["target"] for e in m["edges"]}


def test_findings_attached_to_components(client, demo_scan):
    h, d = demo_scan
    m = client.get(f"/api/scans/{d['id']}/architecture", headers=h).json()
    attached = {fid for n in m["nodes"] for fid in n["findings"]}
    code_findings = {f["id"] for f in d["findings"] if f["engine"] != "osv"}
    assert code_findings <= attached
