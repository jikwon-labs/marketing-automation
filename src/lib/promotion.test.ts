import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { generate, note, remake } from "./planner";
import { changeEventSource, promotion, promotionIssue } from "./promotion";
import { initial } from "./studio";

const features = "퇴근길에 들르는 동네 서점 저녁책방입니다. 혼자 책 읽기가 어려운 직장인에게 이번 토요일 12월 26일 오후 4시부터 5시까지 열리는 묵독 모임을 알리고 싶어요. 각자 읽고 싶은 책 한 권을 가져오면 됩니다. 6명까지 무료로 함께 읽습니다. 참여하려면 댓글로 신청해 주세요.";
const b = { name: "저녁책방", id: "shop", features, mood: "친근하게", link_url: null };
const now = Date.parse("2026-12-22T18:00:00+09:00");
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  vi.stubEnv("ANTHROPIC_API_KEY", "");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

test("모임 글은 한 편마다 일시와 참여 조건을 담고 시작 후에는 만들지 않는다", async () => {
  const s = initial();
  const posts = await generate(b, s, "user");
  expect(posts.map((p) => p.date)).toEqual(["2026-12-23", "2026-12-25", "2026-12-26"]);
  for (const p of posts) {
    for (const fragment of ["12월 26일 오후 4시", "묵독 모임", "저녁책방", "한 권", "6명", "무료", "댓글로 신청"])
      expect(p.text).toContain(fragment);
    expect(p.text).not.toMatch(/알리고 싶|이번 토요일/);
    expect(promotionIssue(p, now)).toBe("");
  }
  expect(await generate(b, s, "user")).toEqual([]);
  expect(await generate(b, initial(), "user", { from: "2026-12-27" })).toEqual([]);
  const [p] = posts;
  expect(promotionIssue({ ...p, date: "2026-12-26", time: "16:00" }, now)).toContain("16:00 전까지");
  expect(promotionIssue({ ...p, text: "신청하세요." }, now)).toContain("본문");
  expect(promotionIssue(p, Date.parse("2026-12-26T16:00:00+09:00"))).toContain("지났습니다");
});

test("연도와 시각을 구분하고 모호한 날짜를 이듬해로 넘기지 않는다", () => {
  const read = (text: string) => promotion(text, "2026-12-22");
  expect(read("2027년 1월 2일 오전 12시 반 행사")).toEqual({ date: "2027-01-02", time: "00:30" });
  expect(read("2027-01-02 16:30 워크숍")).toEqual({ date: "2027-01-02", time: "16:30" });
  expect(read("12/26(토) 오후 4~5시 독서 모임")?.time).toBe("16:00");
  expect(read("1월 1일 모집")).toEqual({ date: "2026-01-01", time: "00:00" });
  expect(read("2월 30일 모집")?.date).toBe("");
  expect(read("3월 3일 신청 마감, 3월 9일 행사")?.date).toBe("");
  expect(read("4월 1일 모임에 다녀왔어요.")).toBeUndefined();
  expect(read("2026-12-25 버전을 출시했습니다.")).toBeUndefined();
});

test("시간이 비어 있으면 행사 전날까지만 잡고 소재로 만든 글은 같은 시간을 피한다", async () => {
  const s = initial();
  const material = note("user", "행사 안내", "12월 26일 독서 모임. 댓글로 신청하세요.");
  const posts = await generate({ ...b, features: material.text }, s, "user");
  expect(posts.every((p) => p.date < "2026-12-26")).toBe(true);
  const [other] = await generate(b, s, "user", { material: note("user", "행사 안내", features) });
  expect(other.time).toBe("10:30");
  expect(await generate(b, s, "user", { material, from: "2026-12-26" })).toEqual([]);
});

test("원문의 시간 변경은 연결된 예약만 해제하고 검토 전에는 승인을 막는다", async () => {
  const s = initial();
  const [one, two, three] = await generate(b, s, "user");
  Object.assign(one, { status: "예약", account: "acct", container: "old", text: "직접 고친 글" });
  two.status = "게시됨";
  const updated = features.replace("오후 4시부터 5시", "오후 5시부터 6시");
  expect(changeEventSource(s, features, updated, "2026-12-22")).toBe(2);
  expect(one).toMatchObject({ status: "초안", text: "직접 고친 글", eventReview: true });
  expect(one.container).toBeUndefined();
  expect(one.account).toBeUndefined();
  expect(two.source).toBe(features);
  expect(promotionIssue(three, now)).toContain("다시 만들");
  await remake({ ...b, features: updated }, s, [one, three], "");
  expect(one.text).toContain("오후 5시부터 6시");
  expect(one.history).toEqual(["직접 고친 글"]);
  expect(promotionIssue(one, now)).toBe("");
  expect(promotionIssue({ ...three, text: three.history[0] }, now)).toContain("본문");
});

test("짧은 소개를 쪼개거나 신청 한 문장만으로 수를 채우지 않는다", async () => {
  const intro = "직장인을 위한 동네 서점입니다. 읽고 싶은 책을 신청하세요.";
  const posts = await generate({ ...b, features: intro }, initial(), "user");
  expect(posts.map((p) => p.text)).toEqual([intro]);
});
