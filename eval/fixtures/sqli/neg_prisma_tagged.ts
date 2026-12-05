import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
export const search = (term: string) => prisma.$queryRaw`SELECT * FROM "Product" WHERE name = ${term}`;
