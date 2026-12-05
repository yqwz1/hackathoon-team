const db = require("./db");
async function findUser(email) {
  return db.query("SELECT * FROM users WHERE email = $1", [email]);
}
async function count() { return db.query("SELECT count(*) FROM users"); }
module.exports = { findUser, count };
