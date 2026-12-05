// Defensive test: CORS options must not allow arbitrary origins.
const path = require("path");
const root = process.argv[2];
process.env.ALLOWED_ORIGINS = "https://shop.example";
const opts = require(path.join(root, "src/server/corsOptions.js"));
const origin = opts.origin;
const allows = (o) => origin === "*" || origin === true || (Array.isArray(origin) && origin.includes(o)) || origin === o;
if (origin === "*" || origin === true) { console.log("FAIL: wildcard/reflective origin still configured"); process.exit(1); }
if (allows("https://attacker.invalid")) { console.log("FAIL: unknown origin is allowed"); process.exit(1); }
if (!allows("https://shop.example")) { console.log("FAIL: configured origin is not allowed"); process.exit(1); }
console.log("PASS: unknown origins rejected; only configured ALLOWED_ORIGINS accepted");
