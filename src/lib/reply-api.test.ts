import { afterEach, expect, test, vi } from "vitest";
import { sendReply, validateReply, pendingReplies, moderateReply, type Message } from "./reply-api";
import { reserve, account } from "./reply-store";
import { safeDraft } from "./reply-draft";
import type { Connection } from "./providers";
import type { Tx } from "./db";
import { day } from "./studio";

vi.mock("server-only", () => ({}));
const ig: Connection = {
  provider: "instagram", remote: "123", brand: "b", expires: new Date(), secret: "", problem: null,
};
const dm: Message = {
  provider: "instagram", kind: "DM", sender_id: "456", remote: ig.remote, event: "msg-1",
  blocked: false, resolved: false, created: new Date(),
};
const text = "확인하겠습니다.";
const comment = { ...dm, kind: "댓글", event: "12345" };
const thread = { ...comment, provider: "threads", kind: "답글" };
const threads = { ...ig, provider: "threads" as const };

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("DM의 24시간 경계와 수신거부, 본인, 빈 수신자, 통신량 제한을 검사한다", () => {
  const now = +dm.created + day;
  expect(validateReply(dm, text, now - 1)).toBe("instagram_business_manage_messages");
  expect(() => validateReply(dm, text, now)).toThrow("24시간");
  expect(() => validateReply({ ...dm, blocked: true }, text)).toThrow("거부");
  expect(() => validateReply({ ...dm, sender_id: dm.remote }, text)).toThrow("보낸 사람");
  expect(() => validateReply({ ...dm, sender_id: null }, text)).toThrow("보낸 사람");
  expect(() => validateReply(dm, "가".repeat(334))).toThrow("바이트");
  expect(() => validateReply({ ...dm, kind: "멘션", event: "567" }, text)).toThrow("원래 채널");
});

test("DM은 원본과 발신자에게만 보내고 댓글은 댓글 번호에 답한다", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ message_id: "reply", recipient_id: "456" }))
    .mockResolvedValueOnce(Response.json({ id: "78" }));
  vi.stubGlobal("fetch", fetch);
  expect(await sendReply(ig, "token", dm, text)).toBe("성공");
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
    recipient: { id: dm.sender_id }, message: { text }, reply_to: { mid: dm.event },
  });
  expect(await sendReply(ig, "token", comment, text)).toBe("성공");
  expect(fetch.mock.calls[1][0]).toMatch(/\/12345\/replies$/);
  expect(await sendReply(threads, "token", comment, text)).toBe("실패");
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("응답이 없으면 확인 불가, 권한이 거절되면 실패로 처리하고 자동 재시도하지 않는다", async () => {
  const fetch = vi.fn().mockRejectedValueOnce(Error()).mockResolvedValueOnce(Response.json({}, { status: 403 }));
  vi.stubGlobal("fetch", fetch);
  expect(await sendReply(ig, "token", dm, text)).toBe("확인 불가");
  expect(await sendReply(ig, "token", comment, text)).toBe("실패");
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("스레드는 원본 답글에 컨테이너를 연결하고 게시 응답 유실을 구분한다", async () => {
  vi.useFakeTimers();
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ id: "90" }))
    .mockResolvedValueOnce(Response.json({ status: "FINISHED" })).mockRejectedValueOnce(Error());
  vi.stubGlobal("fetch", fetch);
  const sent = sendReply(threads, "token", thread, text);
  await vi.advanceTimersByTimeAsync(30000);
  expect(await sent).toBe("확인 불가");
  expect(fetch.mock.calls[0][1].body.get("reply_to_id")).toBe(thread.event);
  expect(fetch.mock.calls[2][1].body.get("creation_id")).toBe("90");
  expect(fetch).toHaveBeenCalledTimes(3);
});

test("스레드 승인 대기열에서 다음 페이지의 주소와 토큰은 전달하지 않는다", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({
    data: [{ id: "7", text, reply_approval_status: "pending" }],
    paging: { next: "https://example.com/?access_token=test", cursors: { after: "cursor" } },
  })).mockResolvedValueOnce(Response.json({ success: true })).mockRejectedValueOnce(Error());
  vi.stubGlobal("fetch", fetch);
  expect(await pendingReplies("token", "8", "")).toEqual({ replies: [{ id: "7", text }], next: "cursor" });
  expect(await moderateReply("token", "7", true)).toBe("성공");
  expect(await moderateReply("token", "7", false)).toBe("확인 불가");
  expect(fetch.mock.calls[1][1].body.get("approve")).toBe("true");
  expect(fetch.mock.calls[2][1].body.get("approve")).toBe("false");
});

test("답글 권한이 없거나 동일 이벤트가 선점되면 중단한다", async () => {
  vi.stubEnv("TOKEN_KEY", "aa".repeat(32));
  for (const key of ["APP_URL", "WEBHOOK_VERIFY_TOKEN", "THREADS_CLIENT_ID", "THREADS_CLIENT_SECRET"]) vi.stubEnv(key, "test");
  const sql = vi.fn().mockResolvedValueOnce([{ ...threads, scopes: "threads_basic" }]).mockResolvedValueOnce([]);
  await expect(account(sql as unknown as Tx, "b", "threads", "123", "threads_manage_replies")).rejects.toThrow("권한");
  await expect(reserve(sql as unknown as Tx, threads, "user", "7", "send", "전송")).rejects.toThrow("이미 요청");
});

test("가격과 일정을 단정하는 답글은 제안하지 않는다", () => {
  expect(safeDraft("내일 출시됩니다.")).not.toContain("내일");
  expect(safeDraft("구독은 한 달에 9,000원입니다.")).not.toContain("9,000");
  expect(safeDraft(text)).toBe(text);
});
