const childProcess = require("child_process");
function backup(db) {
  return childProcess.execSync("pg_dump " + db + " > /tmp/backup.sql"); // EXPECT manaa.command-injection.child-process-exec
}
module.exports = backup;
