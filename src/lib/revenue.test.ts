import { createHmac, randomUUID } from "node:crypto";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { acceptRevenue, issueRevenueKey } from "./revenue";
import { money } from "./revenue-format";
import { open, seal } from "./providers";

const mocks = vi.hoisted(() => ({
  sql: vi.fn(),
  access: vi.fn(),
  activity: vi.fn(),
  save: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("./supabase/server", () => ({ requireUser: async () => ({ userId: "user" }) }));
vi.mock("./db", () => ({
  ...mocks,
  db: () => ({ begin: (fn: (sql: unknown) => unknown) => fn(mocks.sql) }),
  studio: async () => ({ s: {}, version: 7 }),
}));

const brand = randomUUID();
const key = "test-key";
const event = { brand, link: randomUUID(), event: randomUUID(), kind: "purchase", amount: 500, currency: "KRW" };

function request(data: object, seconds = 0, secret = key) {
  const body = JSON.stringify(data);
  const time = String(Math.floor(Date.now() / 1000) + seconds);
  const signature = createHmac("sha256", secret).update(time + "." + body).digest("hex");
  return new Request("https://example.com/api/revenue", {
    method: "POST",
    headers: { "content-type": "application/json", "x-morak-timestamp": time, "x-morak-signature": signature },
    body,
  });
}

beforeEach(() => {
  vi.stubEnv("TOKEN_KEY", "ab".repeat(32));
  mocks.access.mockResolvedValue({ id: brand, owner: true });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

function validKey() {
  mocks.sql.mockResolvedValueOnce([{ secret: seal({ access: key }, "revenue:" + brand) }]);
}

test("소유자만 키를 발급·교체하고 활동 기록에는 키를 남기지 않는다", async () => {
  mocks.access.mockResolvedValueOnce({ id: brand, owner: false });
  await expect(issueRevenueKey(brand, 7, true)).rejects.toThrow("소유자");
  await expect(issueRevenueKey(brand, 6, false)).rejects.toThrow("바뀌었습니다");
  expect(mocks.sql).not.toHaveBeenCalled();
  mocks.sql.mockResolvedValueOnce([]).mockResolvedValueOnce([]);
  const first = await issueRevenueKey(brand, 7, false);
  const stored = mocks.sql.mock.calls[1][2];
  expect(stored).not.toContain(first);
  expect(open(stored, "revenue:" + brand).access).toEqual(first);
  expect(() => open(stored, "revenue:" + randomUUID())).toThrow();
  expect(JSON.stringify(mocks.activity.mock.calls)).not.toContain(first);
  mocks.sql.mockResolvedValueOnce([{}]);
  await expect(issueRevenueKey(brand, 7, false)).rejects.toThrow("발급 상태");
  mocks.sql.mockResolvedValueOnce([{}]).mockResolvedValueOnce([]);
  expect(await issueRevenueKey(brand, 7, true)).not.toEqual(first);
});

test("잘못된 시각, 서명, 만료된 키와 다른 프로젝트의 링크를 거절한다", async () => {
  for (const offset of [-301, 310]) expect(await acceptRevenue(request(event, offset))).toBe(401);
  expect(mocks.sql).not.toHaveBeenCalled();
  validKey();
  expect(await acceptRevenue(request(event, 0, "old-key"))).toBe(401);
  mocks.sql.mockResolvedValueOnce([]);
  expect(await acceptRevenue(request(event))).toBe(401);
  validKey();
  mocks.sql.mockResolvedValueOnce([]);
  expect(await acceptRevenue(request(event))).toBe(403);
  expect(mocks.sql).toHaveBeenCalledTimes(4);
});

test("허용하지 않은 구매자 정보와 금액·통화 오류는 저장 전 거절한다", async () => {
  for (const patch of [
    { email: "buyer@example.com" }, { name: "이름" }, { card: "번호" }, { event: "주문번호" }, { amount: 0 },
    { amount: -1 }, { amount: 1.1 }, { amount: 1e20 }, { amount: "500" }, { currency: "ZZZ" }, { currency: "usd" },
  ]) expect(await acceptRevenue(request({ ...event, ...patch }))).toBe(400);
  expect(await acceptRevenue(request({ body: "x".repeat(2048) }))).toBe(413);
  expect(mocks.sql).not.toHaveBeenCalled();
});

test("결제와 환불을 각각 받고 응답이 유실돼 재전송해도 한 번만 기록한다", async () => {
  for (const data of [event, { ...event, event: randomUUID(), kind: "refund" }]) {
    validKey();
    mocks.sql.mockResolvedValueOnce([{}]).mockResolvedValueOnce([{}]);
    expect(await acceptRevenue(request(data))).toBe(204);
  }
  expect(mocks.sql.mock.calls[2][0].join("")).toContain("on conflict(brand,event) do nothing");
  for (const same of [true, false]) {
    validKey();
    mocks.sql.mockResolvedValueOnce([{}]).mockResolvedValueOnce([]).mockResolvedValueOnce(same ? [{}] : []);
    expect(await acceptRevenue(request({ ...event, amount: same ? 500 : 600 }))).toBe(same ? 204 : 409);
  }
});

test("최소 단위로 집계한 매출은 통화별 소수 자릿수와 큰 정수의 정확도를 유지한다", () => {
  expect(money("9007199254740993", "KRW")).toBe("9,007,199,254,740,993 KRW");
  expect(money("-12", "USD")).toBe("-0.12 USD");
  expect(money("1234", "KWD")).toBe("1.234 KWD");
});
