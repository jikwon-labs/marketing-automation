import type { AiProvider } from "./ai-providers";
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

export type AiRequest = { brand: string; user: string | null; op: string; provider: AiProvider; revision: string };

export async function aiRequest(sql: Tx, brand: string, user: string | null, op: string): Promise<AiRequest | undefined> {
  const [key] = await sql`select revision, provider from private.ai_key where brand=${brand}`;
  if (key) return { brand, user, op, provider: key.provider, revision: key.revision };
}

export function encryptionReady() {
  return /^[a-f0-9]{64}$/i.test(process.env.TOKEN_KEY ?? "");
}

export const monthStart = (sql: Tx) =>
  sql`(date_trunc('month', statement_timestamp() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')`;

export function codexReady() {
  return /^sha256:[a-f0-9]{64}$/.test(process.env.MORAK_CODEX_IMAGE ?? "");
}

type Usage = { provider: AiProvider; person: string | null; requests: number; tokens: number; spent: number; held: number };
export async function aiOverview(sql: Tx, brand: string, owner: boolean) {
  const [key] = await sql`select provider, monthly_limit, monthly_runs from private.ai_key where brand=${brand}`;
  const ai = !!key && encryptionReady() && (key.provider !== "codex" || codexReady());
  const aiProvider = (key?.provider ?? null) as AiProvider | null;
  if (!owner) return { ai, aiProvider, aiManagement: null };
  const usage = await sql<Usage[]>`
    select person, provider, count(*)::int requests, sum(input_tokens + output_tokens)::float8 tokens,
      coalesce(sum(micro_usd) filter (where status='settled'),0)::float8 spent,
      coalesce(sum(micro_usd) filter (where status in ('pending','unknown')),0)::float8 held
    from private.ai_usage where brand=${brand} and at>=${monthStart(sql)} group by person, provider order by person, provider`;
  return { ai, aiProvider, aiManagement: {
    ready: encryptionReady(), codexReady: codexReady(),
    limit: key ? Number(key.monthly_limit) : null, runs: (key?.monthly_runs ?? null) as number | null, usage: [...usage],
  } };
}
