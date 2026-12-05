import jwt from "jsonwebtoken";
export const check = (t: string) => jwt.verify(t, "eval-fixture-key-123456", { algorithms: ["HS256"] }); // EXPECT manaa.secrets.hardcoded-jwt-secret
