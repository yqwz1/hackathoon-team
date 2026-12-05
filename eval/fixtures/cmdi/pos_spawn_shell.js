const { spawn } = require("child_process");
function convert(name) {
  return spawn("convert " + name + " out.png", { shell: true }); // EXPECT manaa.command-injection.child-process-exec
}
module.exports = convert;
