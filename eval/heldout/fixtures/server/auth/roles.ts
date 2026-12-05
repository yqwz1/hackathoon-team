import jwt from "jsonwebtoken";
export function role(token: string) {
  const payload: any = jwt.decode(token); // EXPECT manaa.auth.jwt-decode-without-verify
  return payload?.role;
}
