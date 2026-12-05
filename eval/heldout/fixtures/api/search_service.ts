import { pool } from "./pool";
function whereClause(field: string, value: string): string {
  return `SELECT * FROM items WHERE ${field} = '${value}'`; // EXPECT manaa.sql-injection.string-built-query
}
export const find = (f: string, v: string) => pool.query(whereClause(f, v));
