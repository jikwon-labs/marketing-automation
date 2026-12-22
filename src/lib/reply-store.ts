import "server-only";
import { db, activity, type Tx } from "./db";
import { ensure } from "./input";
import { available, type Connection } from "./providers";
import type { Message, Outcome } from "./reply-api";

export async function inbound(sql: Tx, brand: string, id: string) {
  const [item] = await sql<(Message & { body: string; category: string })[]>`
    select provider,remote,kind,sender_id,event,created,resolved,body,category,
      exists(select 1 from private.opt_out o where o.remote=i.remote and o.sender_id=i.sender_id) blocked
    from private.inbox i where brand=${brand} and id=${id}`;
  ensure(item && !item.resolved, "아직 처리하지 않은 메시지를 선택해 주세요.");
  return item;
}

export async function account(sql: Tx, brand: string, provider: string, remote: string | null, scope: string) {
  ensure(provider === "instagram" || provider === "threads");
  ensure(available(provider) && process.env.WEBHOOK_VERIFY_TOKEN, "앱 키와 웹훅을 설정한 뒤 다시 연결해 주세요.");
  const [a] = await sql<(Connection & { scopes: string })[]>`select * from private.connection where brand=${brand}
    and provider=${provider} and remote=${remote} and problem is null`;
  ensure(a && a.scopes.split(/[,\s]+/).includes(scope), "계정과 답글 권한을 확인한 뒤 다시 연결해 주세요.");
  return a;
}

type Operation = "send" | "moderate";
export async function reserve(sql: Tx, a: Connection, user: string, event: string, operation: Operation, action: string) {
  const rows = await sql`insert into private.reply_attempt(provider,remote,event,operation,brand)
    values (${a.provider},${a.remote},${event},${operation},${a.brand})
    on conflict(provider,remote,event,operation) do update set outcome='확인 불가',created=now(),brand=excluded.brand
    where private.reply_attempt.outcome='실패' returning event`;
  ensure(rows.length, "이미 요청한 항목입니다. 원래 채널에서 결과를 확인해 주세요.");
  await activity(sql, a.brand, user, action);
}

export async function finish(a: Connection, event: string, operation: Operation, outcome: Outcome) {
  await db()`update private.reply_attempt set outcome=${outcome} where brand=${a.brand} and provider=${a.provider}
    and remote=${a.remote} and event=${event} and operation=${operation}`;
  return outcome === "확인 불가" ? "확인 불가 · 다시 보내지 말고 원래 채널에서 확인해 주세요."
    : outcome === "실패" ? "실패 · 계정 권한과 내용을 확인해 주세요." : "성공";
}
