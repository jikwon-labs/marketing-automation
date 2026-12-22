"use client";
import { useState } from "react";
import Link from "next/link";
import { CadenceFields } from "@/app/ui/cadence";
import { useStableRows } from "@/app/ui/stable-rows";
import { quietButton } from "@/app/styles";
import { promotion } from "@/lib/promotion";
import { MOODS } from "@/lib/project-input";
import { cadenceSource, projectSource, channels, stamp, topics, kindLabel, postStatusLabel, type Note } from "@/lib/studio";
import { RevenuePanel, LinkRevenue } from "./revenue-panel";
import { Picture, Media } from "./media";
import { useSpace, Action, Copy, Form, panel, title, row, field, muted, sub } from "./shared";
import { AiSettings } from "./ai-settings";
import { PageMaterials } from "./page-materials";

function NoteEditor({ memory, item, done }: { memory: boolean; item?: Note; done?: () => void }) {
  const [image, set] = useState(item?.image ?? "");
  const [uploading, setUploading] = useState(false);
  const groups = memory
    ? ["말투", "주제", "표현", "자주 묻는 질문"]
    : ["새 기능 출시", "개발 비하인드", "사용자 피드백", "목표 달성", "행사 안내", "참고 자료"];
  return (
    <Form
      op={memory ? "메모리 저장" : "소재 저장"}
      source={JSON.stringify(item)}
      busy={uploading}
      data={{ id: item?.id ?? "", image }}
      button={item ? "수정 완료" : "추가"}
      done={() => {
        set("");
        done?.();
      }}
      reset={!item}
    >
      <select className={field} name="kind" defaultValue={item?.kind} aria-label="분류">
        {[...new Set([...groups, ...(item ? [item.kind] : [])])].map((k) => (
          <option key={k} value={k}>{kindLabel(k)}</option>
        ))}
      </select>
      <textarea
        rows={3}
        name="text"
        className={field}
        defaultValue={item?.text}
        placeholder={
          memory ? "다음 글에서도 지킬 내용을 적어 주세요." : "겪은 일이나 사용자 반응을 적어 주세요. 개인정보는 빼 주세요."
        }
        maxLength={2000}
        required
      />
      {!memory && item && promotion(item.text, item.at) && <p className={muted}>일정을 바꾸면 이 소재로 예약한 글은 초안으로 돌아갑니다. 본문과 이미지를 다시 확인해 주세요.</p>}
      {memory ? (
        <input name="reason" defaultValue={item?.reason} placeholder="이유 또는 근거 (선택)" className={field} />
      ) : (
        <Media image={image} onBusy={setUploading} onChange={set} />
      )}
    </Form>
  );
}
export function Notes({ memory = false }: { memory?: boolean }) {
  const { s, name, brand } = useSpace();
  const [edit, set] = useState("");
  const [channel, pick] = useState("스레드");
  const list = memory ? s.memory : s.notes;
  const ordered = useStableRows(list, String(memory));
  return (
    <>
      <h1 className={title}>{memory ? "AI 메모리" : "소재함"}</h1>
      <p className={muted}>
        {memory
          ? "AI가 이 프로젝트의 다음 초안을 만들 때 참고할 내용입니다."
          : "소재를 골라 초안을 만들어 보세요. 만든 글을 확인한 뒤 예약할 수 있습니다."}
      </p>
      <section className={panel}>
        <NoteEditor memory={memory} />
      </section>
      {!memory && <PageMaterials key={brand.link_url} />}
      {memory &&
        s.suggestions?.map((n) => (
          <section className={panel} key={n.id}>
            <h2>AI가 제안한 문구 수정 규칙 · {n.reason}</h2>
            <Form op="메모리 저장" data={{ kind: n.kind, reason: n.reason, id: n.id }} button="메모리에 반영">
              <textarea className={field} name="text" defaultValue={n.text} />
            </Form>
            <Action op="제안 삭제" data={{ id: n.id }}>
              제안 닫기
            </Action>
          </section>
        ))}
      {!memory && brand.owner && (
        <details className={panel}>
          <summary className="cursor-pointer">RSS · GitHub 릴리스 피드 {s.feeds.length}개</summary>
          <Form op="피드 추가" button="피드 추가" reset>
            <input
              className={field}
              type="url"
              name="url"
              required
              placeholder="https://github.com/org/repo/releases.atom"
            />
          </Form>
          {s.feeds.map((url) => (
            <div key={url} className={row}>
              {url}
              <Action op="피드 삭제" data={{ text: url }}>
                삭제
              </Action>
            </div>
          ))}
        </details>
      )}
      {!memory && !!list.length && (
        <label className={row}>
          초안 채널
          <select className={quietButton} value={channel} onChange={(e) => pick(e.target.value)}>
            {channels.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      )}
      <button className={quietButton + " disabled:opacity-50"} disabled={!ordered.reordered} onClick={ordered.reset}>최신순</button>
      {!list.length && <p className={muted}>{memory ? "아직 저장한 내용이 없습니다." : "아직 저장한 소재가 없습니다."}</p>}
      {ordered.rows.map((n) => (
        <article key={n.id} className={panel}>
          {edit === n.id ? (
            <>
              <NoteEditor memory={memory} item={n} done={() => set("")} />
              <button onClick={() => set("")}>취소</button>
            </>
          ) : (
            <>
              <h2 className={sub}>{kindLabel(n.kind)}</h2>
              <p className="whitespace-pre-line">{n.text}</p>
              {n.image && <Picture src={n.image} />}
              {n.reason && <p>근거 · {n.reason}</p>}
              <p className={muted}>
                {name(n.author)} · {stamp(n.at)}
                {n.editor && " · 수정 " + name(n.editor) + " " + stamp(n.updated!)}
              </p>
              <div className={row}>
                <button className={quietButton} onClick={() => set(n.id)}>
                  수정
                </button>
                <Action op={memory ? "메모리 삭제" : "소재 삭제"} data={{ id: n.id }}>
                  삭제
                </Action>
                {!memory && (
                  <Action op="소재로 만들기" primary data={{ id: n.id, channel }}>
                    초안 만들기
                  </Action>
                )}
              </div>
            </>
          )}
        </article>
      ))}
    </>
  );
}
export function Team() {
  const { brand, members, invites } = useSpace();
  return (
    <section className="space-y-4">
      <h2 className={sub}>팀원</h2>
      {members.map((m) => (
        <div className={row} key={m.person}>
          <Link href={"?view=member&member=" + m.person} className="mr-auto underline">
            {m.label}
            {m.email !== m.label && " · " + m.email}
          </Link>
          {m.owner ? "소유자" : brand.owner && <Action op="팀원 제외" data={{ id: m.person }} />}
        </div>
      ))}
      {brand.owner && (
        <>
          <p className={muted}>
            초대한 사람은 등록한 이메일의 Google 계정으로 7일 안에 참여할 수 있습니다. 초대 링크를 직접 보내 주세요.
          </p>
          <Form op="초대" button="초대 링크 만들기" reset>
            <input name="email" type="email" className={field} required placeholder="팀원 이메일" />
          </Form>
          {invites.map((i) => (
            <div className={row} key={i.token}>
              <span className="mr-auto">{i.email}</span>
              <Copy path={"/join/" + i.token} />
              <Action op="초대 취소" data={{ id: i.token }} />
            </div>
          ))}
        </>
      )}
    </section>
  );
}
export function Member() {
  const { members, member, history } = useSpace();
  const p = members.find((m) => m.person === member) ?? members[0];
  return (
    <>
      <h1 className={title}>{p.label} · 팀원 활동</h1>
      <p className={muted}>{p.email}</p>
      {history
        .filter((e) => e.person === p.person)
        .map((e, i) => (
          <p key={i} className="border-t border-line pt-3">
            <time className="mr-4 text-muted">{stamp(e.at)}</time>
            {e.action === "자동 발행" ? "자동 게시" : postStatusLabel(e.action)}
          </p>
        ))}
      {!history.some((e) => e.person === p.person) && <p>아직 변경한 내역이 없습니다.</p>}
    </>
  );
}
export function Config() {
  const { s, brand: b, worker } = useSpace();
  const [cadence, set] = useState(s.cadence);
  const [uploading, setUploading] = useState(false);
  const [logo, setLogo] = useState(s.logo ?? "");
  return (
    <>
      <h1 className={title}>프로젝트 설정</h1>
      {b.owner ? (
        <section className={panel}>
          <Form op="프로젝트 수정" data={{ logo }} busy={uploading} source={projectSource(b, s)}>
            <h2>프로젝트 이미지</h2>
            <Media image={logo} onBusy={setUploading} onChange={setLogo} />
            <div className={row}>
              <label className={row}>
                브랜드 색<input name="color" type="color" defaultValue={s.brandColor ?? "#5e6ad2"} />
              </label>
              <input
                className={field + " flex-1"}
                name="font"
                defaultValue={s.typeface}
                placeholder="브랜드 글꼴 메모"
                maxLength={60}
              />
            </div>
            <label className="block">
              프로젝트 이름
              <input className={field} name="name" maxLength={60} required defaultValue={b.name} />
            </label>
            <label className="block">
              서비스 설명
              <textarea id="description" className={field + " scroll-mt-24"} rows={4} name="features" maxLength={2000} required defaultValue={b.features} />
            </label>
            <p className={muted}>행사 안내는 날짜와 시작 시간을 하나만 적어 주세요. 예를 들어 2027년 1월 9일 오후 4시로 적으면 그 전에만 모집 글을 잡습니다. 일정을 바꾸면 관련 예약이 초안으로 돌아갑니다.</p>
            <label className="block">
              말투
              <select className={field} name="mood" defaultValue={b.mood ?? ""}>
                <option value="">선택 안 함</option>
                {MOODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label className="block">
              금지 표현
              <input className={field} name="banned" placeholder="쉼표로 구분" defaultValue={s.banned} />
            </label>
          </Form>
        </section>
      ) : (
        <p>프로젝트 정보와 연결 계정은 소유자가 관리합니다.</p>
      )}
      <AiSettings />
      <section id="cadence" className={panel + " scroll-mt-20"}>
        <h2 className={sub}>게시 주기</h2>
        {!worker && <p className="text-warn">자동 작업이 설정되지 않았습니다. 초안 만들기와 예약 관리는 직접 할 수 있습니다.</p>}
        <Form op="게시 주기" source={cadenceSource(s)} data={{ cadence: JSON.stringify(cadence) }} button="주기 저장">
          <fieldset disabled={!b.owner}>
            <CadenceFields cadence={cadence} set={(v) => set(v.cadence)} />
            <label className="mt-3 block">
              첫 게시 시각 (한국 시간, 이후 4시간 간격)
              <input type="number" className={field} required name="start" min={0} max={15} defaultValue={s.start} />
            </label>
          </fieldset>
        </Form>
      </section>
      <section className={panel}>
        <Team />
      </section>
      {b.owner && (
        <details className={panel}>
          <summary className="cursor-pointer text-danger">프로젝트 삭제</summary>
          <Form op="프로젝트 삭제" button="영구 삭제" danger>
            <p>예약과 게시 기록도 삭제됩니다. 되돌릴 수 없습니다. 확인을 위해 {b.name} 이름을 그대로 입력해 주세요.</p>
            <input name="name" className={field} required autoComplete="off" placeholder={b.name} />
          </Form>
        </details>
      )}
    </>
  );
}
export function Account() {
  const { mail, profile: p, projects, user, members } = useSpace();
  const [on, set] = useState(!!p?.email);
  return (
    <>
      <h1 className={title}>계정 설정</h1>
      <p>로그인 이메일 · {members.find((m) => m.person === user)?.email}</p>
      <Form op="계정 설정">
        <label className="block">
          이름
          <input name="name" className={field} maxLength={40} defaultValue={p?.name} />
        </label>
        <label className="block">
          표시 이름
          <input
            className={field}
            name="display"
            defaultValue={p?.display}
            maxLength={40}
            placeholder="비워 두면 이름으로 표시됩니다."
          />
        </label>
        <section className={panel}>
          <label className={row}>
            <input type="checkbox" name="enabled" checked={on} onChange={(e) => set(e.target.checked)} />
            결과 메일 받기
          </label>
          {on && (
            <>
              {!mail && <p className="text-warn">메일 서버가 설정되지 않아 아직 메일은 보낼 수 없습니다. 받을 항목은 저장됩니다.</p>}
              <input
                type="email"
                name="email"
                className={field}
                required
                defaultValue={p?.email}
                placeholder="수신 이메일"
              />
              <h2>메일 받을 프로젝트</h2>
              {projects.map((b) => (
                <label className={row} key={b.id}>
                  <input type="checkbox" name="projects" value={b.id} defaultChecked={p?.projects.includes(b.id)} />
                  {b.name}
                </label>
              ))}
              <h2>알림 받을 항목</h2>
              <div className={row}>
                {topics.map((t) => (
                  <label key={t} className={row}>
                    <input type="checkbox" name="topics" value={t} defaultChecked={p?.topics.includes(t)} />
                    {t}
                  </label>
                ))}
              </div>
            </>
          )}
        </section>
      </Form>
    </>
  );
}
export function Links() {
  const { links, brand } = useSpace();
  return (
    <>
      <h1 className={title}>추적 링크</h1>
      <p className={muted}>게시물마다 다른 링크를 만들어 클릭 수를 집계합니다. 검색으로 다시 들어온 방문과 가입은 추적 링크별로 집계할 수 없습니다.</p>
      <details className={panel}>
        <summary className="cursor-pointer">GA4를 사용하지 않는 사이트의 방문·가입 집계</summary>
        <p>방문자 동의를 받은 뒤 사이트에 아래 스크립트를 넣으세요. 예시 코드의 서비스 주소를 모락 주소로 바꾸세요.</p>
        <code>{'<script src="https://서비스주소/track.js"></script>'}</code>
        <p>
          가입이나 결제가 완료되면 각각 <code>marketingEvent(&quot;sign_up&quot;)</code>,{" "}
          <code>marketingEvent(&quot;purchase&quot;)</code>를 호출합니다. 같은 탭에서 발생한 가입·결제 이벤트를 집계합니다.
        </p>
      </details>
      <RevenuePanel />
      <section className={panel}>
        <Form op="링크 추가" button="링크 만들기" reset>
          <input className={field} name="kind" required placeholder="링크 이름" />
          <input
            className={field}
            name="url"
            required
            type="url"
            defaultValue={brand.link_url ?? ""}
            placeholder="https://"
          />
          <select className={field} name="channel">
            {channels.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <label className={row}>
            <input type="checkbox" name="listed" />
            공개 프로필에 표시
          </label>
        </Form>
      </section>
      <div className={row}>
        <Link href={"/profile/" + brand.id} target="_blank">
          프로필 링크 페이지
        </Link>
        <Copy path={"/profile/" + brand.id} />
      </div>
      {links.map((l) => (
        <article key={l.id} className={panel}>
          <h2>
            {l.label} · 클릭 {l.clicks}회 {l.listed && "· 공개"}
          </h2>
          <p>
            브라우저 집계 · 방문 {l.visits} · 가입 {l.signups} · 결제 {l.purchases}
          </p>
          <LinkRevenue totals={l.revenue} />
          <p className={muted + " wrap-anywhere"}>{l.destination}</p>
          <div className={row}>
            <Copy path={"/r/" + l.id} />
            {l.revenue.length ? <span className={muted}>서버 확인 내역이 있어 삭제할 수 없습니다.</span> : <Action op="링크 삭제" data={{ id: l.id }} />}
          </div>
        </article>
      ))}
    </>
  );
}
