// Defensive test: JWT signing key must come from process.env.JWT_SECRET, not a literal.
const path = require("path");
const Module = require("module");
const root = process.argv[2];
const seen = [];
const stub = { sign: (p, key) => { seen.push(key); return "stub.token"; }, verify: (t, key) => { seen.push(key); return { sub: 1 }; } };
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "jsonwebtoken") return stub;
  return origLoad.apply(this, arguments);
};
process.env.JWT_SECRET = "verification-only-" + Math.random().toString(36).slice(2);
const { issueToken, requireUser } = require(path.join(root, "src/server/utils/tokens.js"));
issueToken({ id: 1 });
requireUser({ cookies: { session: "x" } }, { status: () => ({ end() {} }) }, () => {});
if (seen.length < 2) { console.log("FAIL: signing/verification functions not exercised"); process.exit(1); }
if (!seen.every((k) => k === process.env.JWT_SECRET)) { console.log("FAIL: a key other than JWT_SECRET was used"); process.exit(1); }
console.log("PASS: sign and verify both use the JWT_SECRET environment variable");
