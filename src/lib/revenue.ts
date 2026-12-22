import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { activity, db, save } from "./db";
import { ensure } from "./input";
import { withProject } from "./project-action";
import { open, seal } from "./providers";

const currencies = new Set(Intl.supportedValuesOf("currency"));
const eventSchema = z.strictObject({
  brand: z.uuid().toLowerCase(),
  link: z.uuid().toLowerCase(),
  event: z.uuid().toLowerCase(),
  kind: z.enum(["purchase", "refund"]),
  amount: z.int().positive(),
  currency: z.string().refine((code) => currencies.has(code)),
});

const context = (brand: string) => "revenue:" + brand;

export async function issueRevenueKey(id: string, version: number, replace: boolean) {
  return withProject(id, version, async ({ sql, b, s, user }) => {
    ensure(/^[a-f0-9]{64}$/i.test(process.env.TOKEN_KEY ?? ""), "서버의 토큰 암호화 키를 먼저 설정해 주세요.");
    const current = await sql`select 1 from private.revenue_key where brand=${b.id}`;
    ensure(replace === Boolean(current.length), "키 발급 상태가 바뀌었습니다. 새로고침해 주세요.");
    const key = randomBytes(32).toString("base64url");
    const secret = seal({ access: key }, context(b.id));
    await sql`insert into private.revenue_key(brand,secret) values(${b.id},${secret})
      on conflict(brand) do update set secret=excluded.secret,created=now()`;
    await activity(sql, b.id, user, replace ? "매출 서명 키 교체" : "매출 서명 키 발급");
    await save(sql, b.id, s);
    return key;
  }, true);
}

const limit = 2048;
async function readBody(request: Request) {
  if (Number(request.headers.get("content-length")) > limit) return;
  const reader = request.body?.getReader();
  if (!reader) return;
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks);
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      return;
    }
    chunks.push(value);
  }
}

export async function acceptRevenue(request: Request): Promise<number> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return 415;
  const time = request.headers.get("x-morak-timestamp") ?? "";
  const signature = request.headers.get("x-morak-signature") ?? "";
  if (!/^\d{10}$/.test(time) || !/^[a-f0-9]{64}$/.test(signature)) return 401;
  const bytes = await readBody(request);
  if (!bytes) return 413;
  let input: unknown;
  try {
    input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return 400;
  }
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return 400;
  const { brand, link, event, kind, amount, currency } = parsed.data;
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(time)) > 300) return 401;
  return db().begin(async (sql) => {
    // 키 교체와 서명 검사가 엇갈리지 않게 저장이 끝날 때까지 키를 읽기 잠금한다.
    const [record] = await sql`select secret from private.revenue_key where brand=${brand} for share`;
    if (!record) return 401;
    const key = open(record.secret, context(brand)).access;
    const expected = createHmac("sha256", key).update(time + ".").update(bytes).digest();
    if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) return 401;

    const [tracking] = await sql`select 1 from private.tracking where brand=${brand} and id=${link} for key share`;
    if (!tracking) return 403;
    const inserted = await sql`insert into private.revenue(brand,link,event,kind,amount,currency)
      values(${brand},${link},${event},${kind},${amount},${currency})
      on conflict(brand,event) do nothing returning event`;
    if (inserted.length) return 204;
    // 같은 이벤트 번호로 내용을 바꿔 보내면 성공으로 처리하지 않는다.
    const same = await sql`select 1 from private.revenue where brand=${brand} and event=${event}
      and link=${link} and kind=${kind} and amount=${amount} and currency=${currency}`;
    return same.length ? 204 : 409;
  });
}
