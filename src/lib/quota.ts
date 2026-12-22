import type { Tx } from "./db";
import { ensure } from "./input";

export const generationActions = [
  "시작",
  "일주일 초안",
  "소재로 만들기",
  "다시 쓰기",
  "검색어로 만들기",
  "다시 만들기",
  "모두 다시 만들기",
  "질문",
];

export async function chargeAI(sql: Tx, id: string, user: string, op: string, key = "") {
  const [usage] = await sql`select count(*)::int as n from private.activity
    where brand=${id} and at>now()-interval '1 hour' and action=any(${sql.array([...generationActions, "생성 요청"])})`;
  ensure(usage.n < 30, "프로젝트당 한 시간에 30회까지 생성할 수 있습니다.");
  const [request] = await sql`insert into private.activity (brand,person,action,detail)
    values(${id},${user},'생성 요청',${JSON.stringify({ op, key })}::text::jsonb) returning id`;
  return request.id;
}
