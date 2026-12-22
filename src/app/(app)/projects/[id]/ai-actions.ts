"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { save } from "@/lib/db";
import { ensure, InputError } from "@/lib/input";
import { withProject } from "@/lib/project-action";
import { seal } from "@/lib/providers";
import { aiProviders } from "@/lib/ai-providers";
import { codexReady, encryptionReady } from "@/lib/quota";

const change = z.discriminatedUnion("op", [
  z.object({ op: z.literal("delete") }),
  z.object({ op: z.literal("budget"), dollars: z.string().optional(), runs: z.string().optional() }),
  z.object({ op: z.enum(["create", "replace"]), dollars: z.string().optional(), runs: z.string().optional(), provider: z.enum(aiProviders).default("claude"), key: z.string().trim() }),
]);

export async function updateAI(id: string, version: number, input: z.input<typeof change>) {
  try {
    await withProject(id, version, async ({ sql, s }) => {
      const data = change.parse(input);
      const [existing] = await sql`select provider from private.ai_key where brand=${id}`;
      ensure((data.op === "create") === !existing, "키 등록 상태가 바뀌었습니다. 새로고침해 주세요.");
      if (data.op === "delete") {
        await sql`delete from private.ai_key where brand=${id}`;
      } else {
        const provider = data.op === "budget" ? existing.provider : data.provider;
        const isCodex = provider === "codex";
        const { dollars = "", runs = "" } = data;
        if (isCodex) ensure(/^\d{1,6}$/.test(runs) && Number(runs) <= 100000,
          "Codex 월 실행 한도는 0~100,000회 사이의 정수로 입력해 주세요.");
        else ensure(/^\d{1,5}(?:\.\d{1,2})?$/.test(dollars) && Number(dollars) <= 10000,
          "월 예산은 0~10,000달러 사이에서 소수점 두 자리까지 입력해 주세요.");
        const limit = isCodex ? 0 : Math.round(Number(dollars) * 100) * 10000;
        const monthlyRuns = isCodex ? Number(runs) : null;
        if (data.op === "budget") {
          await sql`update private.ai_key set monthly_limit=${limit}, monthly_runs=${monthlyRuns} where brand=${id}`;
        } else {
          ensure(encryptionReady(), "서버에 TOKEN_KEY 설정이 필요합니다.");
          if (provider === "claude") ensure(/^sk-ant-[!-~]{16,500}$/.test(data.key), "Claude API 키 형식을 확인해 주세요.");
          if (provider === "openai") ensure(/^sk-(?!ant-)[a-zA-Z0-9_-]{16,500}$/.test(data.key), "OpenAI API 키 형식을 확인해 주세요.");
          if (isCodex) {
            ensure(codexReady(), "서버에 Codex 실행 환경을 먼저 설정해 주세요.");
            ensure(/^(?!sk-ant-|sk-proj-)[!-~]{20,4096}$/.test(data.key), "Codex 액세스 토큰을 확인해 주세요.");
          }
          const secret = seal({ access: data.key }, provider + ":" + id);
          await sql`insert into private.ai_key(brand,secret,provider,monthly_limit,monthly_runs)
            values(${id},${secret},${provider},${limit},${monthlyRuns})
            on conflict (brand) do update set secret=excluded.secret, monthly_limit=excluded.monthly_limit,
            revision=excluded.revision, provider=excluded.provider, monthly_runs=excluded.monthly_runs`;
        }
      }
      await save(sql, id, s);
    }, true);
    revalidatePath("/projects/" + id);
    return { error: "" };
  } catch (e) {
    return { error: e instanceof InputError ? e.message : "설정을 저장하지 못했습니다. 새로고침 후 확인해 주세요." };
  }
}
