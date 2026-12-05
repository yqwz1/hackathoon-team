const jwt = require("jsonwebtoken");
module.exports = (p) => jwt.sign(p, process.env.JWT_SECRET, { expiresIn: "15m" });
