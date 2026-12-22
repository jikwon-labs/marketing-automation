"use server";
import { withProject } from "@/lib/project-action";
import { diagnose } from "@/lib/account-health";
import type { Connection } from "@/lib/providers";
import { InputError } from "@/lib/input";

export async function checkConnection(id: string, version: number, provider: string) {
  if (provider !== "threads" && provider !== "instagram") return "점검할 채널을 확인해 주세요.";
  try {
    const account = await withProject(id, version, async ({ sql }) => {
      const [a] = await sql<(Connection & { scopes: string })[]>
        `select * from private.connection where brand=${id} and provider=${provider}`;
      return a;
    }, true);
    if (!account) return "계정을 먼저 연결해 주세요.";
    return await diagnose(account);
  } catch (error) {
    return error instanceof InputError ? error.message : "계정 점검을 시작할 수 없습니다. 화면을 새로고침해 주세요.";
  }
}
