import "server-only";
import { z } from "zod";
import { api, ApiError, config, get, type Connection } from "./providers";
import { day } from "./studio";
import { ensure } from "./input";
import { postLength } from "./post-check";

export type Outcome = "성공" | "실패" | "확인 불가";
export type Message = {
  provider: string;
  remote: string | null;
  kind: string;
  sender_id: string | null;
  event: string;
  created: Date;
  blocked: boolean;
  resolved: boolean;
};
export const metaId = z.string().regex(/^\d{1,40}$/);
export function validateReply(m: Message, text: string, now = Date.now()) {
  ensure(!m.resolved && m.event && metaId.safeParse(m.remote).success, "메시지와 연결 계정을 확인해 주세요.");
  ensure(text.length > 0 && text.length <= 500, "답글은 1~500자로 작성해 주세요.");
  if (m.provider === "instagram" && m.kind === "DM") {
    ensure(!m.blocked, "수신을 거부한 계정입니다.");
    ensure(metaId.safeParse(m.sender_id).success && m.sender_id !== m.remote, "보낸 사람을 확인할 수 없습니다.");
    const age = now - m.created.getTime();
    ensure(age >= 0 && age < day, "DM은 받은 뒤 24시간 안에만 답장할 수 있습니다.");
    ensure(Buffer.byteLength(text) <= 1000, "DM은 UTF-8 기준 1,000바이트까지 보낼 수 있습니다.");
    return "instagram_business_manage_messages";
  }
  ensure(metaId.safeParse(m.event).success);
  if (m.provider === "instagram" && m.kind === "댓글") return "instagram_business_manage_comments";
  ensure(m.provider === "threads" && m.kind === "답글", "이 메시지에는 원래 채널에서 답해 주세요.");
  ensure(postLength("스레드", text) <= 500, "스레드 답글 길이를 줄여 주세요.");
  return "threads_manage_replies";
}

async function post(url: string, token: string, body: URLSearchParams | object) {
  const headers = new Headers({ Authorization: "Bearer " + token });
  if (body instanceof URLSearchParams) return api(url, { method: "POST", headers, body });
  headers.set("Content-Type", "application/json");
  return api(url, { method: "POST", headers, body: JSON.stringify(body) });
}

// 전송 후 응답이 유실됐거나 성공 근거가 없으면 다시 보내지 않는다.
async function deliver(send: () => Promise<boolean>): Promise<Outcome> {
  try {
    return (await send()) ? "성공" : "확인 불가";
  } catch (e) {
    return e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 408 ? "실패" : "확인 불가";
  }
}
export async function sendReply(a: Connection, token: string, m: Message, text: string): Promise<Outcome> {
  if (a.provider !== m.provider || a.remote !== m.remote) return "실패";
  const root = config(a.provider).api;
  try {
    validateReply(m, text);
    if (m.kind === "DM")
      return deliver(async () => {
        const result = await post(root + "/" + a.remote + "/messages", token, {
          recipient: { id: m.sender_id }, message: { text }, reply_to: { mid: m.event },
        });
        return !!result.message_id && result.recipient_id === m.sender_id;
      });
    if (m.kind === "댓글")
      return deliver(async () => !!(await post(root + "/" + m.event + "/replies", token, new URLSearchParams({ message: text }))).id);
    const container = await post(root + "/me/threads", token, new URLSearchParams({
      media_type: "TEXT", text, reply_to_id: m.event,
    }));
    const id = metaId.parse(container.id);
    await new Promise((resolve) => setTimeout(resolve, 30000));
    const check = await get(root + "/" + id, token, { fields: "status" });
    if (check.status !== "FINISHED") return check.status === "PUBLISHED" ? "확인 불가" : "실패";
    return deliver(async () => !!(await post(root + "/" + a.remote + "/threads_publish", token,
      new URLSearchParams({ creation_id: id }))).id);
  } catch {
    // 여기까지는 컨테이너 준비만 했고 게시 요청은 보내지 않았다.
    return "실패";
  }
}

const pending = z.object({
  data: z.array(z.object({
    id: metaId, text: z.string().nullable().optional(), reply_approval_status: z.literal("pending"),
  })),
  paging: z.object({ next: z.string().optional(), cursors: z.object({ after: z.string().optional() }).optional() }).optional(),
});
export async function pendingReplies(token: string, media: string, cursor: string) {
  const result = pending.parse(await get(config("threads").api + "/" + metaId.parse(media) + "/pending_replies", token, {
    fields: "id,text,reply_approval_status", approval_status: "pending", ...(cursor && { after: cursor }),
  }));
  return {
    replies: result.data.map(({ id, text }) => ({ id, text: text || "본문이 없는 답글" })),
    next: (result.paging?.next && result.paging.cursors?.after) || "",
  };
}

export function moderateReply(token: string, event: string, approve: boolean) {
  return deliver(async () => (await post(config("threads").api + "/" + metaId.parse(event) + "/manage_pending_reply",
    token, new URLSearchParams({ approve: String(approve) }))).success === true);
}
