import { createHmac, randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";
import { db, loadSpace } from "./db";
import { acceptRevenue, issueRevenueKey } from "./revenue";
import { requireUser } from "./supabase/server";

vi.mock("server-only", () => ({}));
vi.mock("./supabase/server", () => ({ requireUser: vi.fn() }));

test.runIf(process.env.TEST_LOCAL_DB === "1")("서명 키 교체와 동시 결제, 환불을 링크와 통화별로 검증한다", async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:54322/postgres");
  vi.stubEnv("TOKEN_KEY", "ca".repeat(32));
  const sql = db();
  const userId = randomUUID();
  vi.mocked(requireUser).mockResolvedValue({ userId } as Awaited<ReturnType<typeof requireUser>>);
  try {
    await sql`insert into auth.users(id,email) values(${userId},${userId + "@example.com"})`;
    const [row] = await sql`insert into public.brand(workspace_id,name,features)
      select workspace_id,'매출','시험' from public.workspace_member where user_id=${userId} returning id`;
    const brand = row.id;
    const link = randomUUID();
    await sql`insert into private.tracking(id,brand,destination,label) values(${link},${brand},'https://example.com','테스트')`;
    const initial = await loadSpace(brand, userId);
    const key = await issueRevenueKey(brand, initial!.version, false);
    const event = { brand, link, event: randomUUID(), kind: "purchase", amount: 12000, currency: "KRW" };
    function send(patch = {}, secret = key) {
      const time = String(Math.floor(Date.now() / 1000));
      const body = JSON.stringify({ ...event, ...patch });
      const signature = createHmac("sha256", secret).update(time + "." + body).digest("hex");
      return acceptRevenue(new Request("http://localhost/api/revenue", {
        method: "POST",
        headers: { "content-type": "application/json", "x-morak-timestamp": time, "x-morak-signature": signature },
        body,
      }));
    }
    expect(await Promise.all([send(), send()])).toEqual([204, 204]);
    expect(await send({ amount: 100 })).toBe(409);
    expect(await send({ event: randomUUID(), kind: "refund", amount: 3000 })).toBe(204);
    const latest = await loadSpace(brand, userId);
    expect(JSON.stringify(latest)).not.toContain(key);
    const updated = await issueRevenueKey(brand, latest!.version, true);
    expect(await send({ event: randomUUID() })).toBe(401);
    expect(await send({ event: randomUUID(), currency: "USD", amount: 500 }, updated)).toBe(204);
    const result = await loadSpace(brand, userId);
    expect(result?.links[0].purchases).toBe(0);
    expect(result?.links[0].revenue).toEqual([
      { currency: "KRW", sales: "12000", refunds: "3000" },
      { currency: "USD", sales: "500", refunds: "0" },
    ]);
  } finally {
    await sql`delete from public.workspace where id in (select workspace_id from public.workspace_member where user_id=${userId})`;
    await sql`delete from auth.users where id=${userId}`;
    await sql.end();
    vi.unstubAllEnvs();
  }
});
