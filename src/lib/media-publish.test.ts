import { afterEach, expect, test, vi } from "vitest";
import { publish, type Connection } from "./providers";
import { signedVideo } from "./video";
import { emptyContent, issues, type Post } from "./studio";
import { fitsVideo } from "./post-check";
import { fitsImage, mp4Duration } from "./media-format";

vi.mock("server-only", () => ({}));
vi.mock("./video", () => ({ signedVideo: vi.fn() }));
const sql = vi.hoisted(() => vi.fn());
vi.mock("./db", () => ({ db: () => sql }));

const account: Connection = {
  provider: "threads", remote: "owner", brand: "project", secret: "", problem: null, expires: new Date(),
};
const post: Post = {
  ...emptyContent("2026-12-22"),
  text: "예시", id: "post", author: "user", status: "예약", source: "", why: "", revision: 0, history: [],
};
const images = [{ image: "/media/first", alt: "첫 장" }, { image: "/media/second", alt: "다음 장" }];
const jpeg = Buffer.from("ffd8ffc0000b080190014001011100ffda0008010100003f0000ffd9", "hex");

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

test("글은 이전 이미지 형식도 읽고 동영상 혼합과 21번째 이미지를 막는다", () => {
  expect(issues({ ...post, ...images[0] }, "")).toHaveLength(0);
  expect(issues({ ...post, channel: "인스타그램", video: "id" }, "")).toHaveLength(0);
  expect(issues({ ...post, video: "id", ...images[0] }, "")).not.toHaveLength(0);
  expect(issues({ ...post, images: Array(21).fill(images[0]), ...images[0] }, "")).not.toHaveLength(0);
});
test("잘못된 파일과 채널 규격을 벗어난 길이, 크기, 비율을 거른다", () => {
  expect(fitsVideo(50000000, 300)).toBe(true);
  expect(fitsVideo(50000001, 300)).toBe(false);
  expect(fitsVideo(1, 2.99)).toBe(false);
  expect(fitsVideo(1, 301)).toBe(false);
  expect(mp4Duration(jpeg)).toBeUndefined();
  expect(mp4Duration(Buffer.from("0000000166747970", "hex"))).toBeUndefined();
  expect(fitsImage(jpeg, "인스타그램")).toBe(true);
  const narrow = Buffer.from(jpeg);
  narrow.writeUInt16BE(200, 9);
  expect(fitsImage(narrow, "인스타그램")).toBe(false);
  expect(fitsImage(narrow, "스레드")).toBe(true);
});

test.each(["instagram", "threads"] as const)("%s 캐러셀은 자식마다 대체 텍스트를 넣고 순서를 지킨다", async (provider) => {
  sql.mockResolvedValue([{ body: jpeg }]);
  vi.stubEnv("CRON_SECRET", "mock");
  vi.stubEnv("APP_URL", "https://localhost");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  for (const id of ["child1", "child2", "parent"]) fetch.mockResolvedValueOnce(Response.json({ id }));
  fetch.mockResolvedValueOnce(Response.json({ status_code: "FINISHED", status: "FINISHED" }));
  fetch.mockImplementation(async () => Response.json({ id: "published" }));
  const result = await publish({ ...account, provider }, "token", { ...post, ...images[0], images });
  expect(result).toEqual({ status: "게시됨", remote: "published" });
  const body = (index: number) => fetch.mock.calls[index][1].body as URLSearchParams;
  expect(body(0).get("is_carousel_item")).toBe("true");
  expect(body(0).get("alt_text")).toBe("첫 장");
  expect(body(1).get("alt_text")).toBe("다음 장");
  expect(body(2).get("children")).toBe("child1,child2");
  expect(body(2).get("media_type")).toBe("CAROUSEL");
  expect(body(4).get("creation_id")).toBe("parent");
});

test.each(["instagram", "threads"] as const)("%s 동영상은 저장한 번호로만 이어서 확인하고 게시 응답 유실 시 멈춘다", async (provider) => {
  const a = { ...account, provider };
  const video = { ...post, video: "video" };
  vi.mocked(signedVideo).mockResolvedValue("https://localhost/signed");
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ id: "container" }))
    .mockResolvedValueOnce(Response.json({ status: "IN_PROGRESS", status_code: "IN_PROGRESS" }))
    .mockResolvedValueOnce(Response.json({ status: "FINISHED", status_code: "FINISHED" }))
    .mockRejectedValueOnce(Error());
  vi.stubGlobal("fetch", fetch);
  const first = await publish(a, "token", video);
  expect(first).toEqual({ status: "예약", container: "container" });
  expect(fetch.mock.calls[0][1].body.get("media_type")).toBe(provider === "threads" ? "VIDEO" : "REELS");
  const saved = { ...video, container: first.container, containerAt: Date.now() };
  expect(await publish(a, "token", saved)).toEqual(first);
  expect(await publish(a, "token", saved)).toMatchObject({ status: "확인 불가", retryable: false });
  expect(fetch).toHaveBeenCalledTimes(4);
  expect(signedVideo).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[3][1].body.get("creation_id")).toBe("container");
});

test("권한 없는 파일은 외부 서비스를 호출하지 않는다", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  sql.mockResolvedValue([]);
  vi.mocked(signedVideo).mockRejectedValue(Error());
  expect((await publish(account, "token", { ...post, ...images[0], images })).status).toBe("실패");
  expect((await publish(account, "token", { ...post, video: "other" })).status).toBe("실패");
  expect(fetch).not.toHaveBeenCalled();
});
test("동영상 컨테이너 생성 응답이 끊겨도 다시 생성하지 않는다", async () => {
  vi.mocked(signedVideo).mockResolvedValue("https://localhost/signed");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(Error()));
  expect(await publish(account, "token", { ...post, video: "video" })).toMatchObject({ status: "실패", retryable: false });
});
