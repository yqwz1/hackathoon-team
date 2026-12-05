const { spawn } = require("child_process");
module.exports = function lint(file) {
  return spawn(`eslint ${file}`, { shell: true }); // EXPECT manaa.command-injection.child-process-exec
};
