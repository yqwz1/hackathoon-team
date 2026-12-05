// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains the CORRECTED versions of the demo patterns. Not operational; never deploy.
const jwt = require("jsonwebtoken");

function issueToken(user) {
  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "1h" });
}

function requireUser(req, res, next) {
  try {
    req.user = { id: jwt.verify(req.cookies.session, process.env.JWT_SECRET).sub };
    next();
  } catch (e) {
    res.status(401).end();
  }
}

module.exports = { issueToken, requireUser };
