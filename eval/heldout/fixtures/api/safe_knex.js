const db = require("./knex");
module.exports = (email) => db("users").where({ email }).first();
