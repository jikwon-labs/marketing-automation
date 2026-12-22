"use client";
import { AdsPanel } from "./ads-panel";
import { quietButton } from "@/app/styles";
import { Action, Form, panel, title, muted, field, useSpace } from "./shared";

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
      <AdsPanel />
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
      <h2 className="font-semibold">직접 기록한 광고</h2>
      <p className={muted}>여기서 바꾼 상태와 수치는 광고 관리자에 반영되지 않습니다.</p>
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
