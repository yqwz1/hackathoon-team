import fs from "fs";
export function save(req: any) {
  const dest = "./exports/" + req.body.filename;
  fs.writeFileSync(dest, req.body.content); // EXPECT manaa.path-traversal.fs-request-input
}
