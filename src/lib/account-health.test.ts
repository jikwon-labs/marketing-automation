import { afterEach, test, expect, vi } from "vitest";
import { Readable } from "node:stream";
import { diagnose, threadsReport } from "./account-health";
import { seal, social, type Connection } from "./providers";
import { parseAges } from "./follower-ages";

const httpsGet = vi.hoisted(() => vi.fn());
vi.mock("node:https", () => ({ get: httpsGet }));
vi.mock("server-only", () => ({}));
vi.mock("./db", () => ({ db: vi.fn() }));

const account: Connection = {
  brand: "project", remote: "123", provider: "threads", expires: new Date(), secret: "", problem: null,
};

function connected(provider: "threads" | "instagram") {
  vi.stubEnv("APP_URL", "https://example.test");
  vi.stubEnv("TOKEN_KEY", "ab".repeat(32));
  vi.stubEnv(provider.toUpperCase() + "_CLIENT_ID", "client");
  vi.stubEnv(provider.toUpperCase() + "_CLIENT_SECRET", "sensitive-app");
  vi.stubEnv("WEBHOOK_VERIFY_TOKEN", "");
  vi.stubEnv("THREADS_EXTRAS", "");
  const secret = seal({ access: "sensitive-user" }, account.brand + provider);
  return { ...account, provider, secret, scopes: "" };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  httpsGet.mockReset();
});

const ageData = {
  data: [{
    name: "follower_demographics",
    total_value: { breakdowns: [{
      dimension_keys: ["age"],
      results: [{ dimension_values: ["25-34"], value: 41 }, { dimension_values: ["18-24"], value: 33 }],
    }] },
  }],
};
test("스레드 연령대는 별도로 요청하고 계정 지표를 그대로 반환한다", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ data: [] }))
    .mockResolvedValueOnce(Response.json({ data: [{ name: "followers_count", total_value: { value: 100 } }] }))
    .mockResolvedValueOnce(Response.json(ageData));
  vi.stubGlobal("fetch", fetch);
  const ages = vi.fn();
  expect(await social(account, "test", ages)).toEqual([{ label: "팔로워", value: 100 }]);
  expect(fetch.mock.calls[2][0]).toMatch(/threads_insights\?metric=follower_demographics&breakdown=age$/);
  expect(ages).toHaveBeenCalledWith({ rows: [{ label: "18-24", value: 33 }, { label: "25-34", value: 41 }] });
});
test("팔로워가 부족할 때 조회를 생략하고 빈 자료도 0명으로 만들지 않는다", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ data: [] }))
    .mockResolvedValueOnce(Response.json({ followers_count: 99 }))
    .mockResolvedValueOnce(Response.json({ data: [] }));
  vi.stubGlobal("fetch", fetch);
  const ages = vi.fn();
  await social({ ...account, provider: "instagram" }, "test", ages);
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(ages).toHaveBeenCalledWith({ rows: [], reason: expect.stringContaining("100명") });
  expect(parseAges({ data: [] })).toMatchObject({ rows: [], reason: expect.any(String) });
});
test("인스타그램 연령대 조회가 끊겨도 나머지 지표를 버리지 않는다", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ data: [] }))
    .mockResolvedValueOnce(Response.json({ followers_count: 300 }))
    .mockResolvedValueOnce(Response.json({ data: [] }))
    .mockRejectedValueOnce(Error("timeout"));
  vi.stubGlobal("fetch", fetch);
  const ages = vi.fn();
  expect(await social({ ...account, provider: "instagram" }, "test", ages)).toContainEqual({ label: "팔로워", value: 300 });
  expect(fetch.mock.calls[3][0]).toContain("/insights?metric=follower_demographics&breakdown=age&period=lifetime&metric_type=total_value");
  expect(ages).toHaveBeenCalledWith({ rows: [], reason: expect.stringContaining("가져오지 못했") });
});
test("스레드는 토큰 검사 결과의 현재 권한만 비교하고 요청값과 응답 원문을 내보내지 않는다", async () => {
  const data = { user_id: "123", is_valid: true, expires_at: 2000000000, scopes: ["threads_basic", "sensitive-scope"] };
  httpsGet.mockImplementationOnce((_url, _options, resolve) => {
    const response = Readable.from([JSON.stringify({ data })]);
    resolve(Object.assign(response, { statusCode: 200 }));
    return response;
  });
  const report = await diagnose(connected("threads"));
  expect(report).toContain("빠진 권한 threads_content_publish, threads_manage_insights");
  expect(report).not.toContain("sensitive");
  expect(threadsReport({ data }, "123", ["threads_basic"])).toContain("권한이 모두");
  expect(threadsReport({ data }, "456", [])).toContain("다릅니다");
  expect(threadsReport({ data: { is_valid: false } }, "123", [])).toContain("유효하지");
  expect(threadsReport({ data: { ...data, expires_at: 1 } }, "123", [])).toContain("유효하지");
});
test("인스타그램은 읽기 요청만 하고 게시 권한과 인사이트를 구분한다", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ user_id: "123" }))
    .mockResolvedValueOnce(Response.json({ error: { message: "sensitive" } }, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ data: [] }));
  vi.stubGlobal("fetch", fetch);
  const report = await diagnose(connected("instagram"));
  expect(report).toContain("게시 한도 조회 실패");
  expect(report).not.toContain("sensitive");
  expect(fetch.mock.calls.every(([url, init]) => !url.includes("sensitive") && !init.method)).toBe(true);
});
test("응답 유실과 인증 거절을 구분하고 오류의 토큰을 표시하지 않는다", async () => {
  const fetch = vi.fn().mockRejectedValueOnce(Error("sensitive-user"))
    .mockResolvedValueOnce(Response.json({ error: { code: 190 } }, { status: 400 }));
  vi.stubGlobal("fetch", fetch);
  const a = connected("instagram");
  expect(await diagnose(a)).toMatch(/^점검 결과를 확인할 수 없습니다\. 잠시 후 다시 시도해 주세요\.$/);
  expect(await diagnose(a)).toContain("인증이 거절");
  expect(fetch).toHaveBeenCalledTimes(2);
});
