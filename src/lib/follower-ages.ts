import { z } from "zod";
import type { Row } from "./studio";

export type FollowerAges = { rows: Row[]; reason?: string };

const breakdown = z.object({
  dimension_keys: z.tuple([z.literal("age")]),
  results: z.array(z.object({ dimension_values: z.tuple([z.string().min(1).max(32)]), value: z.int().nonnegative() })),
});
const demographics = z.object({
  data: z.array(z.object({
    name: z.string(),
    total_value: z.object({ breakdowns: z.array(breakdown).optional() }).optional(),
  })),
});

export function parseAges(input: unknown): FollowerAges {
  const result = demographics.safeParse(input);
  if (!result.success) return { rows: [], reason: "받은 연령대 자료의 형식을 확인할 수 없습니다." };
  const metric = result.data.data.find((m) => m.name === "follower_demographics");
  const rows = metric?.total_value?.breakdowns?.flatMap((b) =>
    b.results.map(({ dimension_values: [label], value }) => ({ label, value })),
  );
  if (!rows?.length) return { rows: [], reason: "Meta가 연령대 자료를 제공하지 않았습니다. 팔로워가 100명 미만이면 제공되지 않습니다." };
  return { rows: rows.sort((a, b) => a.label.localeCompare(b.label, "ko", { numeric: true })) };
}
