const mysql = require("./mysql");
async function monthly(req) {
  let statement = "SELECT * FROM sales WHERE month = '" + req.query.m + "' AND region = '" + req.query.r + "'";
  return mysql.query(statement); // EXPECT manaa.sql-injection.string-built-query
}
module.exports = monthly;
