"use server";

import { z } from "zod";
import { InputError, ensure } from "@/lib/input";
import { withProject } from "@/lib/project-action";
import { chargeAI } from "@/lib/quota";
import { readMaterials } from "@/lib/page-materials";
import { disclosure, draftStrategies, spelling, type Suggestion } from "@/lib/quality";

const enabled = () => !!(process.env.ANTHROPIC_API_KEY && process.env.CLAUDE_MODEL);

function message(error: unknown, fallback: string) {
  return error instanceof InputError ? error.message : fallback;
}

export async function strategies(id: string, version: number) {
  try {
    const { b, s } = await withProject(id, version, async ({ sql, user, b, s }) => {
      ensure(enabled(), "AI 연결 설정을 확인해 주세요.");
      await chargeAI(sql, id, user, "전략 초안");
      return { b, s };
    });
    return { plans: await draftStrategies(b, s), error: "" };
  } catch (error) {
    return { plans: [], error: message(error, "전략을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.") };
  }
}

export async function proofread(id: string, version: number, input: string) {
  const suggestions: Suggestion[] = [];
  try {
    const text = z.string().min(1).max(6000).parse(input);
    await withProject(id, version, async ({ sql, user }) => {
      if (enabled()) await chargeAI(sql, id, user, "글 검수");
    });
    suggestions.push(...disclosure(text));
    if (enabled()) suggestions.push(...(await spelling(text)));
    return { suggestions, error: "" };
  } catch (error) {
    return { suggestions, error: message(error, "맞춤법 검사를 마치지 못했습니다. 잠시 후 다시 시도해 주세요.") };
  }
}

export async function pageMaterials(id: string, version: number) {
  try {
    const url = await withProject(id, version, async ({ b }) => b.link_url);
    ensure(url, "프로젝트에 서비스 주소를 입력해 주세요.");
    const lines = await readMaterials(url);
    return { lines, error: lines.length ? "" : "페이지에서 소재로 쓸 문장을 찾지 못했습니다." };
  } catch (error) {
    return { lines: [], error: message(error, "페이지를 읽지 못했습니다. 바로 열리는 공개 HTTPS 주소인지 확인해 주세요.") };
  }
}
