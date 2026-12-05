import crypto from "crypto";
export const cacheKey = (url: string) => crypto.createHash("MD5").update(url).digest("hex"); // EXPECT manaa.crypto.weak-hash-algorithm
