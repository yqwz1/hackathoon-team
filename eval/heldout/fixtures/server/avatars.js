const fs = require("fs");
module.exports = (req, res) => {
  fs.createReadStream(`./avatars/${req.params.user}.png`).pipe(res); // EXPECT manaa.path-traversal.fs-request-input
};
