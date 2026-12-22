"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { ensure, InputError } from "@/lib/input";
import { withProject } from "@/lib/project-action";
import { tokenFor } from "@/lib/providers";
import { aiRequest, chargeAI } from "@/lib/quota";
import { draftReply } from "@/lib/reply-draft";
import { validateReply, sendReply, pendingReplies, moderateReply, metaId } from "@/lib/reply-api";
import { inbound, account, reserve, finish } from "@/lib/reply-store";

function problem(e: unknown) {
  return e instanceof InputError ? e.message : "처리하지 못했습니다. 연결 설정과 권한을 확인해 주세요.";
}

export async function suggestReply(id: string, version: number, item: string) {
  try {
    const message = await withProject(id, version, async ({ sql, user }) => {
      const m = await inbound(sql, id, z.uuid().parse(item));
      const ai = await aiRequest(sql, id, user, "답글 초안");
      ensure(ai, "소유자가 프로젝트 설정에서 AI를 연결해야 합니다.");
      await chargeAI(sql, id, user, "답글 초안", item);
      return { body: m.body, category: m.category, ai };
    });
    return { draft: await draftReply(message.body, message.category, message.ai) };
  } catch (e) {
    return { error: problem(e) };
  }
}

export async function submitReply(id: string, version: number, item: string, input: string) {
  let started = false;
  try {
    const text = z.string().trim().parse(input);
    const a = await withProject(id, version, async ({ sql }) => {
      const m = await inbound(sql, id, z.uuid().parse(item));
      return account(sql, id, m.provider, m.remote, validateReply(m, text));
    });
    const token = await tokenFor(a);
    // 토큰 갱신 도중 변경된 권한, 수신거부, 24시간 경과를 전송 직전에 다시 확인한다.
    const m = await withProject(id, version, async ({ sql, user }) => {
      const m = await inbound(sql, id, item);
      const current = await account(sql, id, m.provider, m.remote, validateReply(m, text));
      ensure(current.secret === a.secret, "계정이 변경됐습니다. 화면을 새로고침해 주세요.");
      await reserve(sql, a, user, m.event, "send", "답글 전송");
      return m;
    });
    started = true;
    const message = await finish(a, m.event, "send", await sendReply(a, token, m, text));
    revalidatePath("/projects/" + id);
    return message;
  } catch (e) {
    return started ? "확인 불가 · 원래 채널에서 확인해 주세요." : problem(e);
  }
}

async function loadPending(id: string, version: number, post: string, after: string) {
  const cursor = z.string().max(2048).parse(after);
  const { a, media } = await withProject(id, version, async ({ sql, s }) => {
    const p = s.posts.find((p) => p.id === post && p.channel === "스레드" && p.status === "게시됨");
    ensure(p?.remote && p.account, "연결한 스레드 계정의 게시물을 선택해 주세요.");
    return { a: await account(sql, id, "threads", p.account, "threads_read_replies"), media: p.remote };
  });
  const token = await tokenFor(a);
  return { a, token, page: await pendingReplies(token, media, cursor) };
}

export async function listPending(id: string, version: number, post: string, after: string) {
  try {
    const { a, page } = await loadPending(id, version, post, after);
    const attempts = await db()<{event: string; outcome: string}[]>`select event,outcome from private.reply_attempt
      where provider='threads' and remote=${a.remote} and operation='moderate'
      and event=any(${db().array(page.replies.map((r) => r.id))}::text[])`;
    return { next: page.next, replies: page.replies.map((r) => ({
      ...r, outcome: attempts.find((t) => t.event === r.id)?.outcome,
    })) };
  } catch (e) {
    return { error: problem(e) };
  }
}

export async function decideReply(id: string, version: number, post: string, after: string, event: string, approve: boolean) {
  let started = false;
  try {
    metaId.parse(event);
    z.boolean().parse(approve);
    // 브라우저에서 보낸 답글 번호가 이 프로젝트의 현재 승인 대기열에 속하는지 확인한다.
    const { a, token, page } = await loadPending(id, version, post, after);
    ensure(page.replies.some((r) => r.id === event), "이미 처리됐거나 대기열이 바뀌었습니다. 다시 불러와 주세요.");
    await withProject(id, version, async ({ sql, user }) => {
      const current = await account(sql, id, "threads", a.remote, "threads_manage_replies");
      ensure(current.secret === a.secret, "연결이 변경됐습니다. 다시 불러와 주세요.");
      await reserve(sql, a, user, event, "moderate", approve ? "스레드 답글 승인" : "스레드 답글 거절");
    });
    started = true;
    return await finish(a, event, "moderate", await moderateReply(token, event, approve));
  } catch (e) {
    return started ? "확인 불가 · 스레드에서 확인해 주세요." : problem(e);
  }
}
