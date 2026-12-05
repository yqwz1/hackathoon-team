const knex = require("knex")({ client: "pg" });
function byCity(city) {
  return knex.raw("select * from shops where city = '" + city + "'"); // EXPECT manaa.sql-injection.string-built-query
}
module.exports = byCity;
