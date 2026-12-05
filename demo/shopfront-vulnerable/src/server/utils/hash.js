// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains deliberately insecure patterns for demonstration. Not operational; never deploy.
const crypto = require("crypto");

function hashToken(value) {
  return crypto.createHash("md5").update(String(value)).digest("hex");
}

module.exports = { hashToken };
