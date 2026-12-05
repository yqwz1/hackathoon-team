// MANA'A CONTROLLED DEMO FIXTURE — fictional "Nakhla Market" shop. Synthetic data, fake credentials.
// Contains deliberately insecure patterns for demonstration. Not operational; never deploy.
const cp = require("child_process");

function makeThumbnail(fileName, done) {
  cp.exec("convert uploads/" + fileName + " -resize 200x200 thumbs/" + fileName, done);
}

module.exports = { makeThumbnail };
