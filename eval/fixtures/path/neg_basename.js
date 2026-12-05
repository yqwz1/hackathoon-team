const fs = require("fs");
const path = require("path");
function download(name) {
  return fs.readFileSync(path.join("./files", path.basename(name)));
}
module.exports = download;
