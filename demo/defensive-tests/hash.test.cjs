// Defensive test: hash utility must use SHA-256 (64 hex chars), not MD5 (32 hex chars).
const path = require("path");
const crypto = require("crypto");
const root = process.argv[2];
const { hashToken } = require(path.join(root, "src/server/utils/hash.js"));
const out = hashToken("mana-a-verification");
const expected = crypto.createHash("sha256").update("mana-a-verification").digest("hex");
const md5 = crypto.createHash("md5").update("mana-a-verification").digest("hex");
if (out === md5) { console.log("FAIL: output is an MD5 digest"); process.exit(1); }
if (out !== expected) { console.log("FAIL: output is not a SHA-256 digest"); process.exit(1); }
console.log("PASS: hashToken produces a 256-bit SHA-256 digest");
