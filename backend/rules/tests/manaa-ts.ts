import { exec } from "child_process";
import jwt from "jsonwebtoken";
export function run(name: string) {
  // ruleid: manaa.command-injection.child-process-exec
  exec(`git log ${name}`);
}
export function decode(t: string) {
  // ruleid: manaa.auth.jwt-decode-without-verify
  return jwt.decode(t);
}
export async function q(prisma: any, id: string) {
  // ruleid: manaa.sql-injection.string-built-query
  return prisma.$queryRawUnsafe(`SELECT * FROM orders WHERE id = '${id}'`);
}
