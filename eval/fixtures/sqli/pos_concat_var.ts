import { db } from "./db";
export async function orders(customer: string, sort: string) {
  const sql = "SELECT id FROM orders WHERE customer = '" + customer + "' ORDER BY " + sort;
  return db.query(sql); // EXPECT manaa.sql-injection.string-built-query
}
