import jwt from "jsonwebtoken";
import { config } from "./config";
export const sign = (p: object) => jwt.sign(p, config.jwtSecret);
