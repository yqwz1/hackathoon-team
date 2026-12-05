// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains the CORRECTED versions of the demo patterns. Not operational; never deploy.
const cp = require("child_process");

function makeThumbnail(fileName, done) {
  const safe = require("path").basename(String(fileName));
  cp.execFile("convert", ["uploads/" + safe, "-resize", "200x200", "thumbs/" + safe], done);
}

module.exports = { makeThumbnail };
