import { exec } from "node:child_process";
export function transcode(input: string) {
  exec(`ffmpeg -i ${input} -vf scale=640:-1 out.mp4`); // EXPECT manaa.command-injection.child-process-exec
}
