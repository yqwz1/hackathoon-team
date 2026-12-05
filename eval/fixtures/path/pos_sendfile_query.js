const path = require("path");
function view(req, res) {
  res.sendFile(path.join(__dirname, "docs", req.query.doc)); // EXPECT manaa.path-traversal.fs-request-input
}
module.exports = view;
