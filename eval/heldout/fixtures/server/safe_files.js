const fs = require("fs");
const path = require("path");
module.exports = (req, res) => {
  const base = path.resolve("./avatars");
  const p = path.resolve(base, path.basename(String(req.params.user)) + ".png");
  if (!p.startsWith(base + path.sep)) return res.status(400).end();
  fs.createReadStream(p).pipe(res);
};
