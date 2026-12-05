const cp = require("node:child_process");
module.exports = (host) => cp.exec("ping -c 1 " + host); // EXPECT manaa.command-injection.child-process-exec
