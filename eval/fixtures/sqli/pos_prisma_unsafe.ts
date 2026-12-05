import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
export async function search(term: string) {
  return prisma.$queryRawUnsafe(`SELECT * FROM "Product" WHERE name LIKE '%${term}%'`); // EXPECT manaa.sql-injection.string-built-query
}
