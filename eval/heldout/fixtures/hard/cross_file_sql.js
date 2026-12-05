const db = require("./db");
const { buildFilter } = require("./filters");
module.exports = async (req) => db.query("SELECT * FROM t WHERE " + buildFilter(req.query)); // EXPECT manaa.sql-injection.string-built-query
