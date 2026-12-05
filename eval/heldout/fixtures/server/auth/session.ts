import * as jwt from "jsonwebtoken";
export function createSession(userId: string) {
  return jwt.sign({ sub: userId }, "heldout-literal-signing-key", { expiresIn: "2h" }); // EXPECT manaa.secrets.hardcoded-jwt-secret
}
