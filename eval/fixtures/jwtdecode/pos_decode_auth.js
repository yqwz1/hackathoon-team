const jwt = require("jsonwebtoken");
function isAdmin(token) {
  const claims = jwt.decode(token); // EXPECT manaa.auth.jwt-decode-without-verify
  return claims && claims.role === "admin";
}
module.exports = isAdmin;
