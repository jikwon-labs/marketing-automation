import "server-only";
import { execFile } from "node:child_process";
import { ensure } from "./input";
import { codexReady } from "./quota";
import type { Usage } from "./ai-ledger";

export function codexResult(output: string) {
  let text = "", completed = false, usage: Usage | undefined;
  for (const line of output.split("\n")) {
    if (!line.trim()) continue;
    const event = JSON.parse(line);
    if (event.type === "turn.failed") throw Error("Codex 실행 실패");
    if (event.type === "error") {
      completed = false;
      text = "";
    }
    if (event.type === "item.completed" && event.item?.type === "agent_message") text = event.item.text;
    if (event.type === "turn.completed") {
      completed = true;
      usage = event.usage;
    }
  }
  ensure(completed && typeof text === "string" && text.trim(), "Codex 결과를 확인하지 못했습니다.");
  return { text: text.trim(), usage };
}

export async function runCodex(token: string, prompt: string) {
  ensure(codexReady() && !/[\r\n]/.test(token));
  const args = [
    "run", "--rm", "--pull=never", "--interactive", "--read-only", "--user=1000:1000",
    "--tmpfs=/home/node:rw,nosuid,nodev,size=64m,uid=1000,gid=1000,mode=0700",
    "--tmpfs=/tmp:rw,nosuid,nodev,size=96m,mode=1777", "--cap-drop=ALL", "--security-opt=no-new-privileges",
    "--pids-limit=96", "--memory=512m", "--cpus=1", "--log-driver=none", process.env.MORAK_CODEX_IMAGE!,
  ];
  const output = await new Promise<string>((resolve, reject) => {
    const fail = () => reject(Error("Codex 실행 실패"));
    const child = execFile("docker", args, {
      timeout: 60000, maxBuffer: 1024 * 1024, encoding: "utf8",
      env: { NODE_ENV: process.env.NODE_ENV, PATH: process.env.PATH, HOME: process.env.HOME },
    }, (error, stdout) => {
      if (error) return fail();
      resolve(stdout);
    });
    if (!child.stdin) return fail();
    child.stdin.on("error", fail);
    child.stdin.end(token + "\n" + prompt);
  });
  const result = codexResult(output);
  ensure(!result.text.includes(token), "Codex 결과를 확인하지 못했습니다.");
  return result;
}
