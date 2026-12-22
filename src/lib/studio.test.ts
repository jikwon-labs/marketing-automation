import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { initial, slots, breakdown, dateOf, issues, emptyContent, notify, streak } from "./studio";
import { generate, remake } from "./planner";
import { titles } from "./feeds";
const b = { name: "업무 일지", id: "one", features: "하루 기록을 한 곳에 모아요. 날짜별로 기록을 볼 수 있어요. 항목별 검색을 지원해요. 사진을 첨부할 수 있어요. 기록을 내보낼 수 있어요. 글자 크기를 바꿀 수 있어요. 어두운 화면을 지원해요.", mood: null, link_url: null };
beforeEach(() => vi.stubEnv("ANTHROPIC_API_KEY", ""));
afterEach(() => vi.unstubAllEnvs());
test("첫 글은 자료로만 만들고 이미 쓰인 자리에는 다시 만들지 않는다", async () => {
  const s = initial();
  const posts = await generate(b, s, "user");
  expect(posts.length).toBe(5);
  expect(new Set(posts.map((p) => p.kind)).size).toBe(5);
  expect(posts.every((p) => p.source === b.features && p.status === "초안" && b.features.includes(p.text))).toBe(true);
  expect(await generate(b, s, "user")).toEqual([]);
  const old = posts[0].text;
  await remake(b, s, [posts[0]], "짧게");
  expect(posts[0].history).toEqual([old]);
  expect(posts[0].text).not.toBe(old);
});
test("소재가 한 문장뿐이면 같은 내용으로 개수를 채우지 않는다", async () => {
  const s = initial();
  const brand = { ...b, features: "하루 기록을 한 곳에 모아요." };
  const posts = await generate(brand, s, "user");
  expect(posts.map((p) => p.text)).toEqual([brand.features]);
  expect(await generate(brand, s, "user")).toEqual([]);
  const before = structuredClone(posts[0]);
  await expect(remake(brand, s, posts, "짧게")).rejects.toThrow("소재가 부족합니다");
  expect(posts[0]).toEqual(before);
});
test("한국 시각으로 월요일부터 한 주를 세고, 확정된 글만 기록에 포함한다", async () => {
  expect(dateOf("2026-12-31T15:00:00Z")).toBe("2027-01-01");
  const s = initial();
  expect(slots(s, "2026-12-21").map((p) => p.date)).toEqual([
    "2026-12-21",
    "2026-12-22",
    "2026-12-23",
    "2026-12-25",
    "2026-12-26",
  ]);
  await generate(b, s, "user", { from: "2026-12-21" });
  for (const p of s.posts) {
    p.status = "게시됨";
    p.published = p.date + "T01:00:00Z";
  }
  expect(streak(s, "스레드", "2026-12-27")).toEqual({ goal: 3, weeks: 1, done: 3 });
});
test("분석은 채널을 분리하고 72시간 기록이 없는 글을 제외한다", async () => {
  const s = initial();
  await generate(b, s, "user");
  s.posts.forEach((p, i) => {
    p.kind = "질문";
    p.status = "게시됨";
    p.latest = { views: 1000, replies: 10, at: dateOf() };
    if (i) p.snapshot = { views: 100, replies: 1, at: dateOf() };
  });
  const count = s.posts.filter((p) => p.channel === "스레드" && p.snapshot).length;
  expect(breakdown(s.posts, "스레드")).toEqual([{ kind: "질문", count, views: 100, replies: 1 }]);
});
test("같은 게시물 알림은 하나만 남고 금지어와 표시 누락을 경고한다", () => {
  const s = initial();
  notify(s, "성과", "1시간", "past", "p");
  notify(s, "성과", "3시간", "past", "p");
  expect(s.notices.map((n) => n.text)).toEqual(["3시간"]);
  expect(issues({ ...emptyContent("2026-12-22"), ai: true, text: "단독" }, "단독")).toHaveLength(2);
});
test("RSS와 Atom 제목을 읽고 외부 엔티티를 거부한다", () => {
  expect(titles("<feed><entry><title>새 소식</title></entry></feed>")).toEqual(["새 소식"]);
  expect(titles("<rss><channel><item><title>업데이트</title></item></channel></rss>")).toEqual(["업데이트"]);
  expect(() => titles("<!DOCTYPE rss><rss/>")).toThrow();
});

test("고스트 글과 공유, 중복된 투표 선택지는 함께 승인되지 않는다", () => {
  const post = { ...emptyContent("2026-12-22"), text: "선택해 주세요", thread: { ghost: true, story: true, poll: "가\n가" } };
  const messages = issues(post, "").map((i) => i.message);
  expect(messages.some((m) => m.includes("고스트"))).toBe(true);
  expect(messages.some((m) => m.includes("선택지"))).toBe(true);
  expect(issues({ ...post, thread: { poll: "가\n나" } }, "")).toEqual([]);
});

test("다시 만들 때는 이미지 순서와 설명, 동영상을 보존한다", async () => {
  const s = initial();
  const [one, two] = await generate(b, s, "user");
  const images = ["a", "b"].map((alt) => ({ image: "/media/" + crypto.randomUUID(), alt }));
  const video = crypto.randomUUID();
  Object.assign(one, { ...images[0], images });
  two.video = video;
  await remake(b, s, [one, two], "간단하게");
  expect(one.images).toEqual(images);
  expect(two.video).toBe(video);
  expect(issues({ ...one, channel: "스레드", thread: { approveReplies: true, ghost: true } }, ""))
    .toContainEqual({ message: "고스트 글에는 답글 승인을 설정할 수 없습니다." });
});
