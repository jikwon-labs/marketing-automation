import { z } from "zod";

export const LIMITS = { name: 60, features: 2000 } as const;
export const MOODS = ["담백하게", "친근하게", "재치 있게", "전문적으로"] as const;

const schema = z.object({
  name: z.string().trim().min(1, "프로젝트 이름을 입력해 주세요.").max(LIMITS.name, `프로젝트 이름은 최대 ${LIMITS.name}자까지 입력할 수 있습니다.`),
  features: z
    .string()
    .trim()
    .min(1, "서비스 소개를 입력해 주세요.")
    .max(LIMITS.features, "서비스 소개는 최대 2,000자까지 입력할 수 있습니다."),
  // 고르지 않으면 null 이다.
  mood: z.enum(MOODS).nullable().catch(null),
});

export type ProjectErrors = { name?: string; features?: string };
export type ProjectValues = { name: string; features: string; mood: string };

/** 설명에 섞어 적은 첫 번째 웹 주소를 찾는다. 없으면 null 이다. */
export function findLink(text: string): string | null {
  const pattern = /(?:https?:\/\/|(?<![\w@./-]))(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}(?::\d+)?(?:[/?#][^\s<>"'가-힣]*)?/gi;
  for (const [match] of text.matchAll(pattern)) {
    const trimmed = match.replace(/[.,!?;:)\]]+$/, "");
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    if (URL.canParse(candidate) && candidate.length <= 2048) return new URL(candidate).href;
  }
  return null;
}

export function parseProject(formData: FormData) {
  const read = (key: string) => {
    const value = formData.get(key);
    // 브라우저는 줄바꿈을 두 글자로 보낸다. 글자 수가 화면과 어긋나지 않게 한 글자로 맞춘다.
    return typeof value === "string" ? value.replaceAll("\r\n", "\n") : "";
  };
  const values: ProjectValues = { name: read("name"), features: read("features"), mood: read("mood") };
  const result = schema.safeParse(values);
  if (result.success) {
    return { ok: true as const, values, data: { ...result.data, link: findLink(result.data.features) } };
  }

  const errors: ProjectErrors = {};
  for (const issue of result.error.issues) errors[issue.path[0] as keyof ProjectErrors] ??= issue.message;
  return { ok: false as const, values, errors };
}
