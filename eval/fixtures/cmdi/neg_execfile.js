const { execFile, exec } = require("child_process");
function zip(folder, cb) { execFile("zip", ["-r", "backup.zip", folder], cb); }
function uptime(cb) { exec("uptime", cb); }
module.exports = { zip, uptime };
