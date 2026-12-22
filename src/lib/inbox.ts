import { z } from "zod";
export function classify(text: string) {
  if (/환불|오류|장애|불만|불편|안\s?돼|안\s?되|피해|신고|해킹/.test(text))
    return ["불만", "불편을 드려 죄송합니다. 개인정보를 제외하고 어떤 상황에서 문제가 생겼는지 알려 주시면 확인하겠습니다."];
  if (/구매|가격|결제|구독|얼마|할인/.test(text))
    return ["구매 신호", "관심 가져 주셔서 감사합니다. 어떤 기능을 사용하려는지 알려 주시면 안내해 드릴게요."];
  if (/\?|문의|어떻게|언제|가능/.test(text)) return ["질문", "질문 감사합니다. 말씀하신 내용을 확인하고 안내드리겠습니다."];
  if (/대출|맞팔|수익 보장/.test(text)) return ["스팸", ""];
  if (/좋아|감사|고마|최고/.test(text)) return ["칭찬", "따뜻한 말씀 감사합니다!"];
  return ["기타", "의견 남겨 주셔서 감사합니다."];
}
export type Incoming = {
  senderId?: string;
  account: string;
  event: string;
  kind: string;
  sender: string;
  body: string;
  at: Date;
};
const entry = z.object({
  time: z.number().optional(),
  id: z.string(),
  changes: z
    .array(
      z.object({
        field: z.string(),
        value: z.object({
          id: z.string().optional(),
          text: z.string().optional(),
          from: z.object({ username: z.string().optional(), id: z.string() }).optional(),
        }),
      }),
    )
    .optional(),
  messaging: z
    .array(
      z.object({
        sender: z.object({ id: z.string() }),
        timestamp: z.number(),
        message: z.object({ mid: z.string(), text: z.string().optional(), is_echo: z.boolean().optional() }).optional(),
      }),
    )
    .optional(),
});
export function decodeWebhook(provider: string, input: unknown): Incoming[] {
  const results: Incoming[] = [];
  if (provider === "threads") {
    const parsed = z
      .object({
        target_id: z.string(),
        time: z.number(),
        values: z.object({
          field: z.enum(["replies", "mentions"]),
          value: z.object({
            id: z.string(),
            text: z.string(),
            username: z.string(),
            root_post: z.object({ owner_id: z.string() }).optional(),
          }),
        }),
      })
      .safeParse(input);
    if (!parsed.success) return [];
    const {
      target_id,
      time,
      values: { field, value: v },
    } = parsed.data;
    const account = field === "mentions" ? target_id : v.root_post?.owner_id;
    if (account)
      results.push({
        account,
        event: v.id,
        kind: field === "mentions" ? "멘션" : "답글",
        sender: v.username,
        body: v.text,
        at: new Date(time * 1000),
      });
  } else {
    const result = z.object({ entry: z.array(entry) }).safeParse(input);
    if (!result.success) return [];
    for (const e of result.data.entry) {
      for (const { field, value: v } of e.changes ?? []) {
        if (["comments", "mentions"].includes(field) && v.id && v.text)
          results.push({
            account: e.id,
            event: v.id,
            kind: field === "comments" ? "댓글" : "멘션",
            senderId: v.from?.id,
            sender: v.from?.username ?? v.from?.id ?? "익명",
            body: v.text,
            at: new Date(e.time ? (e.time > 1e12 ? e.time : e.time * 1000) : Date.now()),
          });
      }
      for (const m of e.messaging ?? []) {
        if (m.message?.text && !m.message.is_echo)
          results.push({
            account: e.id,
            event: m.message.mid,
            kind: "DM",
            senderId: m.sender.id,
            sender: m.sender.id,
            body: m.message.text,
            at: new Date(m.timestamp),
          });
      }
    }
  }
  return results;
}
