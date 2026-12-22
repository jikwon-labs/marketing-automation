import "server-only";
import { access, db } from "./db";
import { ensure, InputError } from "./input";
import { open } from "./providers";
import type { AiProvider } from "./ai-providers";
import { codexReady, monthStart, type AiRequest } from "./quota";

// 텍스트 요청만 지원한다. 금액은 1달러의 백만분의 일 단위로 계산한다.
export const models = { claude: "claude-sonnet-4-6", openai: "gpt-5.4-mini", codex: "codex-default" };
export const maxTokens = 5000;
function cost(provider: AiProvider, input: number, output: number, cached = 0) {
  if (provider === "codex") return 0;
  if (provider === "openai") return Math.ceil(((input - cached) * 750 + cached * 75 + output * 4500) / 1000);
  return input * 3 + output * 15;
}

export async function reserveAI({ brand, user, op, revision, provider }: AiRequest, body: string) {
  ensure(provider !== "codex" || codexReady(), "서버에 Codex 실행 환경을 먼저 설정해 주세요.");
  const hold = cost(provider, Buffer.byteLength(body) + 512, maxTokens);
  return db().begin(async (sql) => {
    if (user !== null) ensure(await access(sql, brand, user, true), "프로젝트 접근 권한이 없습니다.");
    else await sql`select id from public.brand where id=${brand} for update`;
    const [key] = await sql`select secret, monthly_limit, monthly_runs from private.ai_key where provider=${provider} and brand=${brand} and revision=${revision}`;
    ensure(key, "AI 키가 바뀌었습니다. 새로고침해 주세요.");
    const [totals] = await sql`select
      coalesce(sum(micro_usd) filter (where at>=${monthStart(sql)}),0) as used,
      count(*) filter (where at>=${monthStart(sql)} and provider='codex') as runs,
      count(*) filter (where at>statement_timestamp()-interval '1 hour') as recent
      from private.ai_usage where brand=${brand} and at>=least(${monthStart(sql)},statement_timestamp()-interval '1 hour')`;
    ensure(Number(totals.recent) < 30, "프로젝트당 한 시간에 AI 요청을 30회까지 보낼 수 있습니다.");
    if (provider === "codex") ensure(Number(totals.runs) < key.monthly_runs,
      "이번 달 Codex 실행 한도에 도달했습니다. 프로젝트 설정에서 한도를 확인해 주세요.");
    else ensure(Number(totals.used) + hold <= Number(key.monthly_limit),
      "이번 달 남은 AI 예산으로는 요청할 수 없습니다. 소유자에게 프로젝트 설정에서 예산을 확인해 달라고 요청하세요.");
    if (provider === "codex") {
      // 여러 서버가 같은 DB를 쓰더라도 실행 자리를 동시에 배정하지 않는다.
      await sql`select pg_advisory_xact_lock(20261223, 69)`;
      const [active] = await sql`select count(*)::int n from private.ai_usage
        where provider='codex' and status='pending' and at>statement_timestamp()-interval '2 minutes'`;
      ensure(active.n < 2, "Codex가 다른 요청을 처리하고 있습니다. 잠시 후 다시 시도해 주세요.");
    }
    let token: string;
    try {
      token = open(key.secret, provider + ":" + brand).access;
    } catch {
      throw new InputError("AI 키를 열 수 없습니다. 소유자가 서버 암호화 설정을 확인해 주세요.");
    }
    const [row] = await sql`insert into private.ai_usage (brand, person, operation, provider, model, micro_usd)
      values (${brand}, ${user}, ${op}, ${provider}, ${models[provider]}, ${hold}) returning id`;
    return { id: row.id as string, token };
  });
}

export type Usage = { input_tokens?: number; output_tokens?: number; input_tokens_details?: { cached_tokens?: number } };
export async function settleAI(id: string, provider: AiProvider, rejected: boolean, usage?: Usage) {
  const input = usage?.input_tokens, output = usage?.output_tokens;
  const valid = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0 && n <= 2_000_000;
  if (!rejected && valid(input) && valid(output) && input > 0) {
    const cached = usage?.input_tokens_details?.cached_tokens;
    const amount = cost(provider, input, output, valid(cached) && cached <= input ? cached : 0);
    await db()`update private.ai_usage set status='settled', micro_usd=${amount},
      input_tokens=${input}, output_tokens=${output} where id=${id} and status='pending'`;
  } else if (rejected) {
    await db()`update private.ai_usage set status='rejected', micro_usd=0 where id=${id} and status='pending'`;
  } else {
    await db()`update private.ai_usage set status='unknown' where id=${id} and status='pending'`;
  }
}
