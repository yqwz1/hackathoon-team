const run = require("child_process").exec;
module.exports = (name) => run("tar czf out.tgz " + name); // EXPECT manaa.command-injection.child-process-exec
