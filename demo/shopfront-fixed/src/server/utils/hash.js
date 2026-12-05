// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains the CORRECTED versions of the demo patterns. Not operational; never deploy.
const crypto = require("crypto");

function hashToken(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}

module.exports = { hashToken };
