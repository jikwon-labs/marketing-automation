"use client";
import { useState } from "react";
import { day, stamp } from "@/lib/studio";
import { Action, Form, panel, title, row, muted, field, useSpace } from "./shared";

export function InboxPage() {
  const { inbox, now, s, brand, accounts } = useSpace();
  const [filter, set] = useState("미처리");
  const rows = inbox.filter((i) => filter === "전체" || filter === (i.resolved ? "처리됨" : "미처리") || filter === i.category);
  const urgent = inbox.filter((i) => i.category === "불만" && !i.resolved && now - Date.parse(i.created) < day).length;
  return (
    <>
      <h1 className={title}>댓글·메시지</h1>
      <p className={muted}>댓글, 답글, 멘션, DM을 모아 볼 수 있습니다. 답변은 내용을 확인한 후 해당 SNS에서 직접 보내 주세요.</p>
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
      <select className={field} value={filter} aria-label="처리 상태와 분류" onChange={(e) => set(e.target.value)}>
        {["미처리", "처리됨", "전체", "질문", "불만", "구매 신호", "칭찬", "스팸", "기타"].map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      {!rows.length && <p className="border-t border-line pt-4">이 조건에 맞는 메시지가 없습니다.</p>}
      {rows.map((i) => {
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
            {!i.resolved && (
              <Form op="답글 저장" data={{ id: i.id }} button="답글 초안 저장">
                <textarea className={field} name="text" defaultValue={i.reply} aria-label="답글 초안" placeholder="문의 내용을 확인하고 직접 답변을 작성해 주세요." required />
              </Form>
            )}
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
