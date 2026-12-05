// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains deliberately insecure patterns for demonstration. Not operational; never deploy.
const jwt = require("jsonwebtoken");

function issueToken(user) {
  return jwt.sign({ sub: user.id }, "nakhla-demo-jwt-signing-key-2026", { expiresIn: "1h" });
}

function requireUser(req, res, next) {
  try {
    req.user = { id: jwt.verify(req.cookies.session, "nakhla-demo-jwt-signing-key-2026").sub };
    next();
  } catch (e) {
    res.status(401).end();
  }
}

module.exports = { issueToken, requireUser };
