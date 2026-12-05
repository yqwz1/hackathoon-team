import { createHash } from "crypto";
import * as c from "crypto";
export const etag = (body: string) => c.createHash("sha1").update(body).digest("base64"); // EXPECT manaa.crypto.weak-hash-algorithm
