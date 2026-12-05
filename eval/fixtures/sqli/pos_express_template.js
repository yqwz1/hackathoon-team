const pool = require("./pool");
async function findUser(req, res) {
  const rows = await pool.query(`SELECT * FROM users WHERE email = '${req.body.email}'`); // EXPECT manaa.sql-injection.string-built-query
  res.json(rows);
}
module.exports = { findUser };
