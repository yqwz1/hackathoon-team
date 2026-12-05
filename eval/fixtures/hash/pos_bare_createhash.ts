import { createHash } from "node:crypto";
export const fp = (s: string) => createHash("md5").update(s).digest("hex"); // EXPECT manaa.crypto.weak-hash-algorithm
