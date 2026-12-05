import jwt from "jsonwebtoken";
const key = process.env.SESSION_KEY as string;
export const sign = (sub: string) => jwt.sign({ sub }, key, { algorithm: "HS256" });
