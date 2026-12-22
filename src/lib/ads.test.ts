import { beforeEach, afterEach, vi, test, expect } from "vitest";
import { seal } from "./providers";
import { reserve } from "./ads-worker";
import {
  loginUrl, instagramActor, createPaused, pauseCampaign, attempt, verifyBudget, pauseReason,
  localDate, fetchCampaigns, type Account, type Campaign,
} from "./ads";
import { withProject } from "./project-action";
import type { Tx } from "./db";

vi.mock("server-only", () => ({}));
vi.mock("./supabase/server", () => ({ requireUser: async () => ({ userId: "member" }) }));
vi.mock("./db", () => ({
  db: () => ({ begin: (task: (sql: object) => unknown) => task({}) }),
  access: async () => ({ owner: false }),
}));

const remote = "101";
const zone = "Asia/Seoul";
const date = localDate(zone);
const a: Account = {
  brand: "92dc612a-3827-4264-8002-f58f6d22554e", remote, currency: "KRW", secret: "",
  expires: new Date(Date.now() + 3600000), campaigns: [], rules: {},
};
const fetch = vi.fn();
beforeEach(() => {
  vi.stubEnv("TOKEN_KEY", "b".repeat(64));
  vi.stubEnv("ADS_CLIENT_ID", "app");
  vi.stubEnv("ADS_CLIENT_SECRET", "demo");
  vi.stubEnv("APP_URL", "https://example.org");
  a.secret = seal({ access: "test" }, a.brand + ":ads:" + remote);
  vi.stubGlobal("fetch", fetch.mockReset());
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("광고 연결은 별도 Facebook 인증을 쓰고 소유자가 아니면 실행하지 않는다", async () => {
  const url = new URL(loginUrl("random"));
  expect(url.hostname).toBe("www.facebook.com");
  expect(url.searchParams.get("redirect_uri")).toBe("https://example.org/connect/ads/callback");
  expect(url.searchParams.get("state")).toBe("random");
  expect(url.searchParams.has("client_secret")).toBe(false);
  const task = vi.fn();
  await expect(withProject(a.brand, 1, task, true)).rejects.toThrow("소유자");
  expect(task).not.toHaveBeenCalled();
});

test("계정 기준 오늘 지출과 구매만 가져오고 중복 전환은 합산하지 않는다", async () => {
  fetch.mockResolvedValueOnce(Response.json({ id: "act_" + remote, name: "Test", currency: "KRW", timezone_name: zone }))
    .mockResolvedValueOnce(Response.json({ data: [{ id: "1", account_id: remote, status: "ACTIVE", name: "캠페인" }] }))
    .mockResolvedValueOnce(Response.json({ data: [{
      date_start: date, account_currency: "KRW", account_id: remote, campaign_id: "1", spend: "3000", clicks: "4",
      actions: [{ action_type: "omni_purchase", value: "2" }, { action_type: "offsite_conversion.fb_pixel_purchase", value: "2" }],
    }] }));
  expect((await fetchCampaigns(a)).rows[0].today).toEqual({ date, spend: 3000, clicks: 4, purchases: 2 });
});

test("프로젝트 상한·통화·실제 세트 예산·캠페인 소속을 서버에서 확인한다", async () => {
  await expect(verifyBudget(a, "4", 50, 51)).rejects.toThrow();
  await expect(verifyBudget({ ...a, currency: "USD" }, "4", 50, 50)).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
  const set = { id: "4", account_id: remote, campaign_id: "5", daily_budget: "50" };
  fetch.mockResolvedValueOnce(Response.json({ ...set, daily_budget: "51" }))
    .mockResolvedValueOnce(Response.json(set)).mockResolvedValueOnce(Response.json({ id: "5", account_id: "102" }))
    .mockResolvedValueOnce(Response.json(set)).mockResolvedValueOnce(Response.json({ id: "5", account_id: remote }));
  await expect(verifyBudget(a, "4", 50, 50)).rejects.toThrow();
  await expect(verifyBudget(a, "4", 50, 50)).rejects.toThrow();
  await expect(verifyBudget(a, "4", 50, 50)).resolves.toBeUndefined();
});

test("광고 생성과 캠페인 정지는 PAUSED만 전송한다", async () => {
  fetch.mockResolvedValueOnce(Response.json({ id: "5" })).mockResolvedValueOnce(Response.json({ id: "6" }))
    .mockResolvedValueOnce(Response.json({ success: true }));
  expect(await createPaused(a, "1", "2", "3", "4")).toBe("6");
  await pauseCampaign(a, "7");
  expect(fetch.mock.calls[0][1].body.get("source_instagram_media_id")).toBe("4");
  expect(fetch.mock.calls[1][1].body.get("status")).toBe("PAUSED");
  expect(fetch.mock.calls[2][1].body.get("status")).toBe("PAUSED");
});

test("중복 요청과 응답 유실로 광고를 다시 만들지 않는다", async () => {
  const sql = vi.fn().mockResolvedValueOnce([{}]).mockResolvedValueOnce([]) as unknown as Tx;
  fetch.mockResolvedValueOnce(Response.json({ id: "9" })).mockRejectedValueOnce(Error("timeout"));
  for (let i = 0; i < 2; i++) {
    if (await reserve(sql, a, "생성", "1:4", "테스트"))
      expect((await attempt(() => createPaused(a, "1", "2", "3", "4"))).outcome).toBe("확인 불가");
  }
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("자동 정지는 기본으로 꺼지고, 기준 초과를 계산할 수 있는 오늘 수치만 사용한다", () => {
  const c: Campaign = { id: "1", name: "광고", status: "ACTIVE", today: { date, spend: 300, purchases: 2, clicks: 5 } };
  const rule = { budget: 300, cost: 149 };
  expect(pauseReason(c, undefined, "KRW", date)).toBeUndefined();
  expect(pauseReason(c, rule, "USD", date)).toBeUndefined();
  expect(pauseReason(c, rule, "KRW", "다른 날")).toBeUndefined();
  expect(pauseReason(c, rule, "KRW", date)).toContain("구매당");
  expect(pauseReason(c, { budget: 299, cost: 0 }, "KRW", date)).toContain("지출");
  expect(pauseReason({ ...c, today: { date, spend: 300, clicks: 0 } }, rule, "KRW", date)).toBeUndefined();
});

test("광고 계정에 연결된 인스타그램 사용자명으로 광고용 번호를 얻는다", async () => {
  const data = [{ id: "5", username: "morak" }];
  fetch.mockResolvedValueOnce(Response.json({ data })).mockResolvedValueOnce(Response.json({ data }));
  expect(await instagramActor(a, "morak")).toBe("5");
  await expect(instagramActor(a, "other")).rejects.toThrow("인스타그램 계정");
});
