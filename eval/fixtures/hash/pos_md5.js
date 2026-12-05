const crypto = require("crypto");
module.exports = (pw) => crypto.createHash("md5").update(pw).digest("hex"); // EXPECT manaa.crypto.weak-hash-algorithm
