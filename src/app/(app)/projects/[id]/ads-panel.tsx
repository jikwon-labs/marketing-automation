"use client";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { stamp } from "@/lib/studio";
import { quietButton } from "@/app/styles";
import { field, muted, panel, row, sub, useSpace } from "./shared";
import { adsPanel, changeAds } from "./ads-actions";

function NumberField({ name, label, value }: { name: string; label: string; value?: string }) {
  return <label>{label}<input className={field} required inputMode="numeric" pattern="[1-9][0-9]*" name={name} defaultValue={value} /></label>;
}

export function AdsPanel() {
  const { brand, version, s, worker, connectError } = useSpace();
  const [data, setData] = useState<Awaited<ReturnType<typeof adsPanel>>>();
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    adsPanel(brand.id, version).then(
      (result) => { if (active) setData(result); },
      () => { if (active) setMessage("계정 정보를 읽지 못했습니다. 화면을 새로고침해 주세요."); },
    );
    return () => { active = false; };
  }, [brand.id, version, refresh]);
  function submit(action: string) {
    return (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      start(async () => {
        try {
          const result = await changeAds(brand.id, version, action, form);
          setMessage(result.message);
          if (result.url) location.assign(result.url);
          else if (action === "생성" || action === "조회") setRefresh((v) => v + 1);
        } catch {
          setMessage("결과를 확인할 수 없습니다. 광고 관리자에서 확인해 주세요.");
        }
      });
    };
  }
  const a = data?.account;
  const krw = a?.currency === "KRW";
  const picks = s.posts.filter((p) => p.channel === "인스타그램" && p.status === "게시됨" && p.remote && p.snapshot)
    .sort((a, b) => b.snapshot!.replies - a.snapshot!.replies).slice(0, 3);
  return (
    <section className={panel + " wrap-anywhere"}>
      <div className={row + " justify-between"}>
        <h2 className={sub}>Meta 광고 계정{a && " · " + a.name + " (" + a.remote + ")"}</h2>
        <a href="https://business.facebook.com/adsmanager/manage" target="_blank" rel="noreferrer" className="underline">광고 관리자 열기</a>
      </div>
      {connectError && <p role="alert">광고 계정 번호와 Facebook의 광고 권한을 확인한 뒤 다시 연결해 주세요.</p>}
      {message && <p role="status">{message}</p>}
      {!data && !message && <p className={muted}>광고 설정을 확인하고 있습니다.</p>}
      {data && !data.ready && <p className={muted}>광고 계정을 연결하려면 서버에 광고 앱 키와 토큰 암호화 키를 설정해 주세요.</p>}
      {data?.ready && !brand.owner && !a && <p className={muted}>프로젝트 소유자가 광고 계정을 연결할 수 있습니다.</p>}
      {data?.ready && brand.owner && (
        <details open={!a}>
          <summary className="cursor-pointer">{a ? "광고 계정 다시 연결" : "Facebook으로 광고 계정 연결"}</summary>
          <form className="mt-3 space-y-2" onSubmit={submit("연결")}>
            <p className={muted}>인스타그램 연결과 별도로 Facebook에서 광고 조회·관리 권한을 허용하세요. 다시 연결하면 자동 정지가 꺼집니다.</p>
            <NumberField name="remote" label="광고 계정 번호" value={a?.remote} />
            <button disabled={pending} className={quietButton}>Facebook으로 이동</button>
          </form>
        </details>
      )}
      {a && <>
        <p className={muted}>연결 만료 {stamp(a.expires)} · {a.synced ? "최근 조회 시도 " + stamp(a.synced) : "조회 전"}</p>
        {a.problem && <p className="text-warn">{a.problem} 이전 조회 결과가 남아 있을 수 있습니다.</p>}
        {brand.owner && <div className={row}>
          <form onSubmit={submit("조회")}><button disabled={pending || !data.ready} className={quietButton}>캠페인 불러오기</button></form>
          <form onSubmit={submit("해제")}><button disabled={pending} className={quietButton}>연결 해제</button></form>
        </div>}
        {!krw && <p className={muted}>원화 계정만 광고 생성과 자동 정지를 사용할 수 있습니다.</p>}
        {!worker && <p className={muted}>자동 조회와 정지는 예약 실행 설정이 필요합니다.</p>}
        {a.synced && !a.problem && !a.campaigns.length && <p>등록된 캠페인이 없습니다.</p>}
        {a.campaigns.map((c) => {
          const rule = a.rules[c.id];
          const r = c.today;
          return (
            <div key={c.id} className="space-y-2 border-t border-line pt-3">
              <h3 className={sub}>{c.name} · {c.status === "ACTIVE" ? "활성" : c.status === "PAUSED" ? "일시정지" : c.status}</h3>
              <p className={muted}>{r ? r.date + " 계정 기준 · 지출 " + r.spend.toLocaleString() + " " + a.currency +
                " · 클릭 " + r.clicks + "회 · 구매 " + (r.purchases == null ? "자료 없음" : r.purchases + "건") : "오늘 성과 자료가 없습니다."}</p>
              {krw && <details>
                <summary className="cursor-pointer">자동 정지 · {rule ? "켜짐" : "꺼짐"}</summary>
                <p className={muted}>하루 지출 {rule?.budget ? rule.budget + "원" : "기준 없음"} · 구매당 비용 {rule?.cost ? rule.cost + "원" : "기준 없음"}</p>
                {brand.owner && (
                  <form key={JSON.stringify(rule)} onSubmit={submit("규칙")} className="mt-2 space-y-2">
                    <p>한 항목이라도 초과하면 이 캠페인 전체를 하루 한 번까지 정지합니다. 구매가 없으면 구매당 비용을 검사하지 않습니다. 0은 꺼짐입니다.</p>
                    <input type="hidden" name="campaign" value={c.id} />
                    <label>하루 지출 (원)<input className={field} type="number" required min={0} name="budget" defaultValue={rule?.budget ?? 0} /></label>
                    <label>구매당 비용 (원)<input className={field} type="number" required min={0} name="cost" defaultValue={rule?.cost ?? 0} /></label>
                    <button className={quietButton} disabled={pending}>정지 기준 저장</button>
                  </form>
                )}
              </details>}
            </div>
          );
        })}
        {krw && brand.owner && data.ready && <details>
          <summary className="cursor-pointer">인스타그램 추천 게시물로 광고 만들기</summary>
          {!picks.length ? <p className={muted}>성과가 집계된 인스타그램 게시물이 없습니다.</p> :
            <form className="mt-3 space-y-2" onSubmit={submit("생성")}>
              <p className={muted}>기존 광고 세트의 타겟과 일 예산을 사용합니다. 게시물당 세트별 한 번만 만들 수 있습니다. 집행은 광고 관리자에서 직접 켜세요.</p>
              <label>댓글이 많은 게시물<select className={field} name="post">{picks.map((p) =>
                <option key={p.id} value={p.id}>{p.text.slice(0, 32)} · 댓글 {p.snapshot!.replies}개</option>)}</select></label>
              <NumberField name="page" label="Facebook 페이지 번호" />
              <NumberField name="set" label="인스타그램 광고 세트 번호" />
              <label>광고 세트에 설정된 일 예산 (원) · 프로젝트 상한 {(s.budget ?? 0).toLocaleString()}원
                <input name="budget" className={field} type="number" required min={1} max={s.budget ?? 0} />
              </label>
              <button className={quietButton} disabled={pending || !s.budget}>일시정지 상태로 만들기</button>
            </form>}
        </details>}
        {data.history.length > 0 && <div className="space-y-2">
          <h3>최근 생성·정지 기록</h3>
          {data.history.map((h, i) => <p className={muted} key={i}>
            {stamp(h.at)} · {h.operation} {h.outcome} · {h.reason} {h.result && "· 번호 " + h.result}
          </p>)}
        </div>}
      </>}
    </section>
  );
}
