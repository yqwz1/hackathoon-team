const jwt = require("jsonwebtoken");
const SECRET = "const-held-secret-value-999";
module.exports = (p) => jwt.sign(p, SECRET); // EXPECT manaa.secrets.hardcoded-jwt-secret
