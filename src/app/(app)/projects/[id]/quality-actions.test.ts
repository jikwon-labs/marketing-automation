import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { InputError } from "../../../../lib/input";
import { pageMaterials, proofread, strategies } from "./quality-actions";

const { access, charge, read, spell, draft, request } = vi.hoisted(() => ({
  request: vi.fn(), access: vi.fn(), charge: vi.fn(), read: vi.fn(), spell: vi.fn(), draft: vi.fn(),
}));

vi.mock("@/lib/input", async () => import("../../../../lib/input"));
vi.mock("@/lib/project-action", () => ({ withProject: access }));
vi.mock("@/lib/quota", () => ({ chargeAI: charge, aiRequest: request }));
vi.mock("@/lib/page-materials", () => ({ readMaterials: read }));
vi.mock("@/lib/quality", async () => ({
  ...(await import("../../../../lib/quality")), spelling: spell, draftStrategies: draft,
}));

beforeEach(() => {
  request.mockResolvedValue({});
  access.mockImplementation((_id, _version, task) => task({ user: "user", sql: {}, b: { link_url: "https://example.com/" }, s: {} }));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

test("권한과 버전 검사가 실패하면 외부 요청을 보내거나 제안을 반환하지 않는다", async () => {
  access.mockRejectedValue(new InputError("권한 없음"));
  expect(await proofread("a", 0, "제품을 제공받았어요.")).toEqual({ suggestions: [], error: "권한 없음" });
  expect((await strategies("a", 0)).error).toBe("권한 없음");
  expect((await pageMaterials("a", 0)).error).toBe("권한 없음");
  for (const fn of [charge, read, spell, draft]) expect(fn).not.toHaveBeenCalled();
});

test("AI 키가 없으면 광고 표시를 검사하고, 페이지에서 문장을 읽어도 AI를 호출하지 않는다", async () => {
  request.mockResolvedValue(undefined);
  read.mockResolvedValue(["소개 문장입니다."]);
  expect((await proofread("a", 1, "제품을 제공받았어요.")).suggestions).toHaveLength(1);
  expect((await pageMaterials("a", 1)).lines).toEqual(["소개 문장입니다."]);
  expect(read).toHaveBeenCalledWith("https://example.com/");
  expect((await strategies("a", 1)).error).toContain("설정");
  for (const fn of [charge, spell, draft]) expect(fn).not.toHaveBeenCalled();
});

test("검수와 전략은 같은 한도를 먼저 확인하고 응답이 끊겨도 재호출하지 않는다", async () => {
  charge.mockRejectedValueOnce(new InputError("사용 한도 초과"));
  expect((await strategies("a", 1)).error).toBe("사용 한도 초과");
  expect(draft).not.toHaveBeenCalled();
  spell.mockRejectedValueOnce(Error("외부 오류 내용"));
  const result = await proofread("a", 1, "제품을 제공받았어요.");
  expect(result.error).not.toContain("외부 오류 내용");
  expect(result.suggestions).toHaveLength(1);
  expect(spell).toHaveBeenCalledTimes(1);
  expect(charge).toHaveBeenCalledTimes(2);
});
