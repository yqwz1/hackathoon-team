const fs = require("fs");
function download(req, res) {
  res.send(fs.readFileSync("./files/" + req.params.name)); // EXPECT manaa.path-traversal.fs-request-input
}
module.exports = download;
