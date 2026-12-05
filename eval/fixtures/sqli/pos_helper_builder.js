const db = require("./db");
function buildQuery(table, id) { return `SELECT * FROM ${table} WHERE id = ${id}`; }
async function load(req) {
  return db.query(buildQuery("invoices", req.params.id)); // EXPECT manaa.sql-injection.string-built-query
}
module.exports = load;
