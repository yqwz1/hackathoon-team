import { promises as fsp } from "fs";
export async function read(req: any) {
  const target = `./uploads/${req.body.file}`;
  return fsp.readFile(target); // EXPECT manaa.path-traversal.fs-request-input
}
