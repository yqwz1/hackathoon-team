import { pool } from "./pool";
export const byId = (id: string) => pool.query("SELECT * FROM items WHERE id = $1", [id]);
export const all = () => pool.query(`SELECT * FROM items ORDER BY created_at DESC`);
export const msg = (n: number) => console.log(`Selected ${n} rows from items`);
