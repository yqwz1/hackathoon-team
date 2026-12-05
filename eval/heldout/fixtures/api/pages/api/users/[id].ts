import type { NextApiRequest, NextApiResponse } from "next";
import { sql } from "../../../lib/db";
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { rows } = await sql.query(`select id, email from users where id = ${req.query.id}`); // EXPECT manaa.sql-injection.string-built-query
  res.status(200).json(rows[0]);
}
