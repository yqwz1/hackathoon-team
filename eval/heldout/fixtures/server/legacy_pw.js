const { createHash } = require("crypto");
exports.hash = (pw) => createHash("sha1").update(pw).digest("hex"); // EXPECT manaa.crypto.weak-hash-algorithm
