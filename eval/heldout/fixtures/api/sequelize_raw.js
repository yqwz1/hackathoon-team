const { sequelize } = require("./models");
exports.byTag = (tag) => sequelize.query("SELECT * FROM posts WHERE tag = '" + tag + "'"); // EXPECT manaa.sql-injection.string-built-query
