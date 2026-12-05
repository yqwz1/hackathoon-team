import { execSync } from "child_process";
export function gitShow(ref: string): string {
  return execSync("git show " + ref).toString(); // EXPECT manaa.command-injection.child-process-exec
}
