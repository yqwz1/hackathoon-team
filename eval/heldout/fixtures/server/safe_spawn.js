const { spawn, execFile } = require("child_process");
module.exports = {
  lint: (file) => spawn("eslint", [file]),
  dump: (db, cb) => execFile("pg_dump", [db], cb),
};
