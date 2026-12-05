const { exec } = require("child_process");
function zip(folder, cb) {
  exec(`zip -r backup.zip ${folder}`, cb); // EXPECT manaa.command-injection.child-process-exec
}
module.exports = zip;
