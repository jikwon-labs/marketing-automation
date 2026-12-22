"use client";
import { useState } from "react";
import { day, stamp } from "@/lib/studio";
import { useStableRows } from "@/app/ui/stable-rows";
import { quietButton } from "@/app/styles";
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
export function Campaigns() {
  const { s, brand, links } = useSpace();
  const ads = s.campaigns ?? [],
    creators = s.creators ?? [];
  const cap = s.budget ?? 0;
  const picks = s.posts
    .filter((p) => p.snapshot)
    .sort((a, b) => b.snapshot!.replies - a.snapshot!.replies)
    .slice(0, 3);
  return (
    <>
      <h1 className={title}>광고와 협업</h1>
      <p className={muted}>
        광고 관리자에서 확인한 지출과 성과를 기록하세요. 예산 경고와 중단 안내는 이 프로젝트에서만 볼 수 있습니다.
      </p>
      {brand.owner && (
        <section className={panel}>
          <Form op="예산 설정" button="상한 저장">
            <label>
              하루 예산 상한 (원)
              <input name="budget" type="number" className={field} defaultValue={cap} required min={0} />
            </label>
          </Form>
        </section>
      )}
      <h2>광고 추천 게시물 · 게시 후 72시간 답글 기준</h2>
      {!picks.length && <p className={muted}>비교할 게시물이 없습니다.</p>}
      {picks.map((p) => (
        <p key={p.id}>
          {p.channel} · {p.text.slice(0, 42)} · 답글 {p.snapshot!.replies}개 / 조회 {p.snapshot!.views}회
        </p>
      ))}
      {brand.owner && (
        <details className={panel}>
          <summary className="cursor-pointer">광고 계획 추가</summary>
          <Form op="광고 계획" reset button="광고를 집행하지 않은 상태로 추가">
            <input className={field} name="text" placeholder="캠페인 이름" required />
            <label>
              하루 예산 (원)
              <input type="number" min={1} max={cap} required name="budget" className={field} />
            </label>
            <label>
              전환당 비용 목표 (원)
              <input type="number" min={1} name="goal" className={field} required />
            </label>
          </Form>
        </details>
      )}
      {ads.map((a) => (
        <article className={panel} key={a.id}>
          <h2>
            {a.name} · {a.active ? "집행 중" : "일시정지"}
          </h2>
          <p>
            일 예산 {a.budget.toLocaleString()}원 · 전환당 목표 {a.goal.toLocaleString()}원
          </p>
          {a.date && (
            <p>
              {a.date} · {a.spent}원 · 전환 {a.results}건
            </p>
          )}
          {a.spent >= a.budget || a.spent > Math.max(1, a.results) * a.goal ? (
            <p className="text-warn">예산 또는 전환당 비용을 확인하고 광고 관리자에서 정지하세요.</p>
          ) : null}
          {brand.owner && (
            <>
              <Form op="광고 기록" data={{ id: a.id }} button="오늘 수치 저장">
                <label>
                  오늘 지출 (원)
                  <input type="number" name="spent" min={0} required className={field} />
                </label>
                <label>
                  전환 수<input type="number" name="results" min={0} required className={field} />
                </label>
              </Form>
              <Action op="상태 전환" data={{ id: a.id }}>
                {a.active ? "광고 중단으로 표시" : "광고 집행으로 표시"}
              </Action>
            </>
          )}
        </article>
      ))}
      <h2 className="text-lg font-semibold">크리에이터 협업</h2>
      <section className={panel}>
        <Form op="협업 추가" button="코드 발급" reset>
          <input name="text" required placeholder="크리에이터 또는 채널명" className={field} />
          <input name="url" className={field} required type="url" placeholder="캠페인 주소" defaultValue={brand.link_url ?? ""} />
        </Form>
      </section>
      {creators.map((c) => (
        <section className={panel} key={c.id}>
          <h2>
            {c.name} · {c.stage}
          </h2>
          <p>
            코드 {c.code} · 클릭 {links.find((l) => l.id === c.id)?.clicks ?? 0}회
          </p>
          <p className={muted}>{c.url}</p>
          <Form op="협업 변경" data={{ id: c.id }}>
            <select name="kind" className={field} defaultValue={c.stage}>
              {["후보", "협의 중", "발송", "게시 완료", "종료"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <textarea name="text" defaultValue={c.text} className={field} placeholder="게시물의 광고 표시 확인" />
          </Form>
          {c.text && !/광고|협찬/.test(c.text.split("\n")[0]) && (
            <p className="text-warn">첫 줄에 광고·협찬 표시가 있는지 확인해 주세요.</p>
          )}
          <button
            type="button"
            className={quietButton}
            onClick={() => navigator.clipboard.writeText(location.origin + "/r/" + c.id)}
          >
            추적 링크 복사
          </button>
        </section>
      ))}
    </>
  );
}
