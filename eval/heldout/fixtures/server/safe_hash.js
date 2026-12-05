const crypto = require("crypto");
exports.digest = (b) => crypto.createHash("sha512").update(b).digest("hex");
exports.hmac = (k, b) => crypto.createHmac("sha256", k).update(b).digest("hex");
