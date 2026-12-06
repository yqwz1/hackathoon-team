"""Local MOCK of the Gemini generateContent endpoint for UI tests (never used in production).
Usage: python e2e/mock_gemini.py 8099   — responds with a schema-valid answer that cites the first finding in <knowledge>.
Send the header x-mock-mode: 429 (via a question containing 'MOCK429') to simulate quota exhaustion."""
import json
import re
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        user = body["contents"][0]["parts"][0]["text"]
        if "MOCK429" in user:
            self.send_response(429); self.end_headers(); self.wfile.write(b'{"error":{"status":"RESOURCE_EXHAUSTED"}}'); return
        m = re.search(r'"finding": "(F-\d{3})"', user)
        fid = m.group(1) if m else None
        src = re.findall(r'"id": "((?:CWE-\d+)|(?:MANAA-KB:[\w-]+))"', user)[:2]
        ar = "Arabic" in body["systemInstruction"]["parts"][0]["text"] and "answer in Arabic" in user
        ans = {"answer": (f"[MOCK] ابدأ بـ {fid}." if ar else f"[MOCK] Start with {fid}.") if fid else "[MOCK] No findings.",
               "facts": [f"[MOCK] {fid} was reported by the scanners."] if fid else [], "risks": ["[MOCK] Conditional impact."],
               "uncertainties": ["[MOCK] Intent is unknown."], "referenced_findings": [fid] if fid else [], "sources": src,
               "confidence": "medium", "limitations": "[MOCK] Mock response for UI tests."}
        out = {"candidates": [{"content": {"parts": [{"text": json.dumps(ans, ensure_ascii=False)}]}, "finishReason": "STOP"}]}
        data = json.dumps(out).encode()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(data)))
        self.end_headers(); self.wfile.write(data)


HTTPServer(("127.0.0.1", int(sys.argv[1] if len(sys.argv) > 1 else 8099)), H).serve_forever()
