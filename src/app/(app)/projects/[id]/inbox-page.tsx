"use client";
import { quietButton, primaryButton } from "@/app/styles";
import { submitReply, suggestReply, listPending, decideReply } from "./reply-actions";
import { useState, useTransition } from "react";
import { useStableRows } from "@/app/ui/stable-rows";
import { day, stamp } from "@/lib/studio";
import { Action, Form, panel, title, row, muted, field, useSpace } from "./shared";

export function InboxPage() {
  const { inbox, now, s, brand, accounts } = useSpace();
  const [filter, set] = useState("미처리");
  const rows = inbox.filter((i) => filter === "전체" || filter === (i.resolved ? "처리됨" : "미처리") || filter === i.category);
  const ordered = useStableRows(rows, filter);
  const urgent = inbox.filter((i) => i.category === "불만" && !i.resolved && now - Date.parse(i.created) < day).length;
  return (
    <>
      <h1 className={title}>댓글·메시지</h1>
      <p className={muted}>댓글, 답글, 멘션, DM을 모아 볼 수 있습니다. 답글을 검토한 뒤 전송을 눌러 주세요.</p>
      <Approvals />
      {brand.owner && (
        <details className={panel}>
          <summary className="cursor-pointer">인스타그램 키워드 비공개 답장 · {s.rule ? "켜짐" : "꺼짐"}</summary>
          {s.rule ? (
            <>
              <p>키워드 · {s.rule.keyword}</p>
              <p>{s.rule.message}</p>
              <Action op="답장 중지" danger />
            </>
          ) : accounts.some((a) => a.provider === "instagram" && a.scopes.includes("instagram_business_manage_messages")) ? (
            <Form op="비공개 답장 승인" button="문구 승인하고 켜기">
              <p>설정 후 새로 달린 댓글이 키워드와 정확히 일치할 때만 한 번 보냅니다. 수신거부한 계정에는 보내지 않습니다.</p>
              <input className={field} name="kind" placeholder="예: 가이드 요청" maxLength={60} required />
              <textarea className={field} name="text" maxLength={500} required placeholder="비공개 답장 문구" />
              <label className={row}>
                <input name="approve" type="checkbox" required />이 문구를 자동으로 보내는 데 동의합니다.
              </label>
            </Form>
          ) : (
            <p>웹훅을 설정하고 메시지 권한을 허용해야 사용할 수 있습니다.</p>
          )}
        </details>
      )}
      {urgent >= 3 && (
        <section className={panel}>
          <h2 className="text-danger">최근 하루 불만 {urgent}건 · 원인을 확인해 주세요.</h2>
          <p>
            공지 초안 · {brand.name} 불편을 드려 죄송합니다. 원인을 확인 중입니다. 확인되는 대로 상황과 조치 일정을 안내하겠습니다.
          </p>
          {brand.owner && !s.paused && (
            <Action op="일시정지" danger>
              전체 예약 정지
            </Action>
          )}
        </section>
      )}
      <div className="flex items-center gap-2">
        <select className={field} value={filter} aria-label="처리 상태와 분류" onChange={(e) => set(e.target.value)}>
          {["미처리", "처리됨", "전체", "질문", "불만", "구매 신호", "칭찬", "스팸", "기타"].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <button className={quietButton + " disabled:opacity-50"} disabled={!ordered.reordered} onClick={ordered.reset}>최신순</button>
      </div>
      {!rows.length && <p className="border-t border-line pt-4">이 조건에 맞는 메시지가 없습니다.</p>}
      {ordered.rows.map((i) => {
        const hours = Math.floor((now - Date.parse(i.created)) / 3600000);
        return (
          <article className={panel} key={i.id}>
            <h2>
              {i.provider === "threads" ? "스레드" : "인스타그램"} · {i.kind} · {i.category}
            </h2>
            <p className={muted}>
              {i.sender} · {stamp(i.created)} ·{" "}
              {i.resolved
                ? "처리됨"
                : i.kind === "DM"
                  ? hours >= 24
                    ? "24시간 경과"
                    : "답변 가능 시간 약 " + (24 - hours) + "시간 남음"
                  : hours + "시간 경과"}
            </p>
            <p className="whitespace-pre-wrap">{i.body}</p>
            {i.outcome && <p>비공개 답장 · {i.outcome}</p>}
            {i.provider === "instagram" &&
              brand.owner &&
              (i.blocked ? (
                <p>수신거부</p>
              ) : (
                <Action op="수신거부" data={{ id: i.id }}>
                  수신거부 기록
                </Action>
              ))}
            {i.sent && <p role="status">답글 전송 · {i.sent}{i.sent === "확인 불가" && " · 원래 채널에서 확인해 주세요."}</p>}
            {!i.resolved && (!i.sent || i.sent === "실패") && <ReplyEditor item={i} />}
            <div className={row}>
              <Action op="응답 처리" data={{ id: i.id }}>
                {i.resolved ? "다시 열기" : "처리 완료"}
              </Action>
              {i.category === "질문" && (
                <details>
                  <summary className="cursor-pointer">질문을 메모리에 추가</summary>
                  <Form op="메모리 저장" data={{ kind: "자주 묻는 질문", reason: i.kind }}>
                    <textarea name="text" className={field} required placeholder="개인정보를 뺀 질문을 적어 주세요." />
                  </Form>
                </details>
              )}
            </div>
          </article>
        );
      })}
    </>
  );
}

function ReplyEditor({ item }: { item: ReturnType<typeof useSpace>["inbox"][number] }) {
  const { brand, version, ai, now, available, pending: saving } = useSpace();
  const [text, setText] = useState(item.reply);
  const [notice, say] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, run] = useTransition();
  const [locked, lock] = useState(false);
  const dm = item.kind === "DM";
  const disabled = item.kind === "멘션" ? "멘션은 원래 채널에서 답해 주세요."
    : dm && item.blocked ? "수신을 거부한 계정입니다."
    : dm && now - Date.parse(item.created) >= day ? "DM 답장 시간이 지났습니다."
    : !available.some((p) => p === item.provider) ? "전송하려면 앱 키와 계정 연결을 설정해 주세요." : "";
  return (
    <div className="space-y-2">
      <Form op="답글 저장" data={{ id: item.id }} button="답글 초안 저장" busy={busy}>
        <textarea className={field} name="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={500}
          aria-label="답글 초안" placeholder="문의 내용을 확인하고 직접 답변을 작성해 주세요." required disabled={busy} />
      </Form>
      {draft && (
        <div className="space-y-2 border-l-2 border-accent pl-3">
          <p className="whitespace-pre-wrap">{draft}</p>
          <button type="button" className={quietButton} disabled={busy}
            onClick={() => { setText(draft); setDraft(""); }}>초안에 적용</button>
        </div>
      )}
      <p className={muted}>
        {ai ? "AI 답글 초안을 누르면 받은 메시지와 분류가 AI에 전달됩니다." : "AI 답글 초안은 소유자가 프로젝트 설정에서 AI를 연결해야 쓸 수 있습니다."}
      </p>
      <div className={row}>
        <button type="button" className={quietButton} disabled={!ai || saving || busy}
          onClick={() => run(async () => {
            setDraft("");
            say("초안을 만들고 있습니다.");
            try {
              const result = await suggestReply(brand.id, version, item.id);
              setDraft(result.draft ?? "");
              say(result.error ?? "사실과 다른 내용이 없는지 확인해 주세요.");
            } catch { say("초안을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요."); }
          })}>AI 답글 초안</button>
        {disabled ? <p className={muted}>{disabled}</p> : (
          <button type="button" className={primaryButton} disabled={locked || !text.trim() || busy || saving}
            onClick={() => run(async () => {
              say("답글을 전송하고 있습니다.");
              const status = await submitReply(brand.id, version, item.id, text)
                .catch(() => "확인 불가 · 다시 보내지 말고 원래 채널에서 확인해 주세요.");
              lock(status === "성공" || status.startsWith("확인 불가"));
              say(status);
            })}>{dm ? "DM 전송" : "공개 답글 전송"}</button>
        )}
      </div>
      <p role="status" className={muted}>{notice}</p>
    </div>
  );
}

type Queue = Awaited<ReturnType<typeof listPending>>;
function Approvals() {
  const { s, brand, accounts, version, available } = useSpace();
  const a = accounts.find((a) => a.provider === "threads" && !a.problem);
  const posts = s.posts.filter((p) => p.channel === "스레드" && p.status === "게시됨" && p.remote && a && p.account === a.remote);
  const [selected, select] = useState("");
  const [queue, show] = useState<Queue>();
  const [cursor, setCursor] = useState("");
  const [notice, say] = useState("");
  const [busy, run] = useTransition();
  const post = selected || posts[0]?.id;
  function load(after: string) {
    run(async () => {
      select(post);
      say("");
      setCursor(after);
      show(await listPending(brand.id, version, post, after).catch(() => ({ error: "대기열을 읽지 못했습니다." })));
    });
  }
  function decide(id: string, approve: boolean) {
    run(async () => {
      const result = await decideReply(brand.id, version, post, cursor, id, approve)
        .catch(() => "확인 불가 · 스레드에서 확인해 주세요.");
      say((approve ? "승인" : "거절") + " · " + result);
      if (!queue?.replies) return;
      if (result === "성공") show({ next: queue.next, replies: queue.replies.filter((r) => r.id !== id) });
      else if (result.startsWith("확인 불가")) show({
        next: queue.next, replies: queue.replies.map((r) => r.id === id ? { ...r, outcome: "확인 불가" } : r),
      });
    });
  }
  return (
    <details className={panel}>
      <summary className="cursor-pointer">스레드 답글 승인 대기열</summary>
      {!available.includes("threads") || !a || !a.scopes.includes("threads_manage_replies") ? (
        <p className={muted}>앱 키와 웹훅을 설정하고 답글 관리 권한으로 스레드를 연결해 주세요.</p>
      ) : !posts.length ? (
        <p className={muted}>현재 계정으로 모락에서 게시한 스레드 글이 없습니다.</p>
      ) : (
        <>
          <select aria-label="답글을 확인할 게시물" className={field} value={post} disabled={busy}
            onChange={(e) => { select(e.target.value); show(undefined); say(""); }}>
            {posts.map((p) => <option key={p.id} value={p.id}>{p.date} · {p.text.slice(0, 50)}</option>)}
          </select>
          <button type="button" className={quietButton} disabled={busy} onClick={() => load("")}>대기열 불러오기</button>
          <p role="status" className={muted}>{busy ? "처리하고 있습니다." : queue?.error || notice}</p>
          {queue?.replies?.length === 0 && <p>이 페이지에 대기 중인 답글이 없습니다.</p>}
          {queue?.replies?.map((r) => (
            <div className="space-y-2 border-t border-line pt-3" key={r.id}>
              <p className="whitespace-pre-wrap">{r.text}</p>
              {r.outcome && <p className={muted}>처리 결과 · {r.outcome}</p>}
              {(!r.outcome || r.outcome === "실패") && (
                <div className={row}>
                  <button type="button" className={quietButton} disabled={busy} onClick={() => decide(r.id, true)}>승인</button>
                  <button type="button" className={quietButton} disabled={busy} onClick={() => decide(r.id, false)}>거절</button>
                </div>
              )}
            </div>
          ))}
          {queue?.next && <button type="button" className={quietButton} disabled={busy} onClick={() => load(queue.next)}>다음 답글</button>}
        </>
      )}
    </details>
  );
}
