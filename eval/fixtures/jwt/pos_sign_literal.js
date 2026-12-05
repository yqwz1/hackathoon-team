const jwt = require("jsonwebtoken");
exports.login = (user) => jwt.sign({ uid: user.id, role: user.role }, "super-secret-signing-key-2026"); // EXPECT manaa.secrets.hardcoded-jwt-secret
