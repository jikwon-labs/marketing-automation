"use client";
import Link from "next/link";
import { useStableRows } from "@/app/ui/stable-rows";
import { checkConnection } from "./health-action";
import { useState, useTransition } from "react";
import { LineChart } from "@/app/ui/line-chart";
import { Segment } from "@/app/ui/segment";
import { ChannelName } from "@/app/ui/channel";
import { quietButton } from "@/app/styles";
import { channels, stamp, breakdown, kindLabel, dateOf, addDays, day, streak, type Provider, type Row } from "@/lib/studio";
import { useSpace, Action, Form, panel, title, field, row, muted, sub } from "./shared";
import { StrategyDrafts } from "./strategy-drafts";

const names = { threads: "스레드", instagram: "인스타그램", ga4: "GA4", gsc: "Search Console" };
export function Connect({ provider }: { provider: Provider }) {
  const { accounts, brand, available, version } = useSpace();
  const [pending, start] = useTransition();
  const [report, setReport] = useState<{ key: string; text: string }>();
  const prefix = provider === "threads" || provider === "instagram" ? provider.toUpperCase() : "GOOGLE";
  const canCheck = brand.owner && available.includes(provider) && (provider === "threads" || provider === "instagram");
  const a = accounts.find((a) => a.provider === provider);
  const key = [brand.id, provider, a?.remote, a?.expires].join("/");
  return (
    <div className="space-y-2 border-t border-line pt-3">
      <div className={row}>
        <strong className="mr-auto text-ink">
          {names[provider]} {a?.handle}
        </strong>
        {brand.owner &&
          (available.includes(provider) ? (
            <a className={quietButton} href={"/connect/" + provider + "?brand=" + brand.id}>
              {a ? "다시 연결" : "연결하기"}
            </a>
          ) : (
            <span className={muted}>서버 설정 대기 중</span>
          ))}
        {a && canCheck && (
          <button
            type="button"
            className={quietButton}
            disabled={pending}
            onClick={() => start(async () => {
              const text = await checkConnection(brand.id, version, provider).catch(() => "응답을 받지 못했습니다. 다시 점검해 주세요.");
              setReport({ key, text });
            })}
          >
            {pending ? "점검 중" : "연결 점검"}
          </button>
        )}
        {a && brand.owner && <Action op="연결 해제" data={{ provider }} />}
      </div>
      {!brand.owner && !a && <p className={muted}>계정 연결은 프로젝트 소유자에게 요청해 주세요.</p>}
      {brand.owner && !available.includes(provider) && (
        <div className="space-y-2 text-sm">
          <p>서버 관리자에게 {names[provider]} 연결 설정을 요청해 주세요. 설정이 끝나면 이 화면을 새로고침하고 ‘연결하기’를 누르세요.</p>
          <details className={muted}>
            <summary className="cursor-pointer">관리자용 설정 항목</summary>
            <p className="mt-1 break-words">서버에서 APP_URL, TOKEN_KEY, {prefix}_CLIENT_ID, {prefix}_CLIENT_SECRET을 확인해 주세요. 비밀 값은 이 화면에 입력하지 마세요.</p>
          </details>
          {(provider === "threads" || provider === "instagram") && (
            <p>연결 전에도 초안을 쓸 수 있습니다. 연결 후에는 <Link href="?view=calendar" className="text-focus underline">캘린더</Link>에서 저장해 둔 일정을 다시 승인해 주세요.</p>
          )}
        </div>
      )}
      {a && (
        <>
          {canCheck && (
            <p role="status" className="break-all text-sm">
              {pending ? "계정과 권한을 조회하고 있습니다." : report?.key === key && report.text}
            </p>
          )}
          <p className={muted + " break-all"}>
            기록된 토큰 만료 · {stamp(a.expires)} (한국 시간)
            <br />
            연결 당시 권한 기록 · {a.scopes}
          </p>
          {a.problem && <p className="text-danger">{a.problem}</p>}
        </>
      )}
    </div>
  );
}
function Bars({ rows }: { rows: Row[] }) {
  const largest = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={i}>
          <div className={row + " justify-between"}>
            <span>{r.label}</span>
            <span className="tabular-nums">
              {r.value.toLocaleString()}
              {r.extra != null && " / " + r.extra.toLocaleString()}
              {r.previous != null && " · 이전 " + r.previous.toLocaleString()}
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-hover">
            <div style={{ width: (r.value / largest) * 100 + "%" }} className="h-full rounded-full bg-chart" />
          </div>
        </div>
      ))}
    </div>
  );
}
export function ProviderPage({ provider: v }: { provider: Provider }) {
  const { brand, s, accounts } = useSpace();
  const social = v === "threads" || v === "instagram";
  const rows = s.dashboard[v] ?? [];
  const ages = s.ages?.[v];
  const dates = rows.filter((r) => r.group === "날짜별 방문 / 가입");
  const connected = accounts.some((a) => a.provider === v);
  return (
    <>
      <h1 className={title}>{names[v]}</h1>
      <Connect provider={v} />
      {v === "threads" &&
        brand.owner &&
        accounts.some((a) => a.provider === v && a.scopes.includes("threads_keyword_search")) && (
          <Form op="키워드 설정" button="수집 키워드 저장">
            <label>
              새 글을 소재함에 모을 키워드
              <input
                className={field}
                name="text"
                defaultValue={s.watch}
                maxLength={80}
                placeholder="비우면 수집을 중지합니다."
              />
            </label>
          </Form>
        )}
      {!social && (
        <>
          <p className={muted}>
            {v === "ga4"
              ? "게시물 외에도 방문이 늘거나 줄 수 있습니다. 최근 24~48시간 수치는 바뀔 수 있습니다."
              : "최근 28일과 이전 28일을 비교합니다. 검색 데이터는 2~3일 늦게 반영될 수 있습니다."}{" "}
            읽기 권한만 사용합니다.
          </p>
          {brand.owner && (
            <Form op="분석 대상" data={{ provider: v }}>
              <label>
                {v === "ga4" ? "GA4 속성 ID" : "사이트 속성"}
                <input
                  required
                  name="text"
                  className={field}
                  defaultValue={s.targets[v]}
                  placeholder={v === "ga4" ? "숫자로 된 속성 ID" : "sc-domain:example.com"}
                />
              </label>
            </Form>
          )}
        </>
      )}
      {social && connected && brand.owner && (
        <div className={panel}>
          <p>자동 게시를 켜면 매주 만든 초안 중 검사를 통과한 글을 바로 예약합니다. 날짜가 있는 행사 안내는 직접 승인해 주세요.</p>
          <Action op="자동 발행" data={{ provider: v }}>
            {s.auto[v] ? "자동 게시 끄기" : "자동 게시 켜기"}
          </Action>
        </div>
      )}
      {!rows.length && (
        <p className="border-t border-line py-4 text-muted">
          {connected ? "아직 계정 데이터를 가져오지 못했습니다." : "계정을 연결하면 실제 수치를 확인할 수 있습니다."}
        </p>
      )}
      {v === "gsc" && rows.length > 0 && (
        <section className={panel}>
          <h2>검색어로 추천하는 콘텐츠</h2>
          {rows
            .filter(
              (r) =>
                r.group?.startsWith("검색어") &&
                (r.value > (r.previous ?? 0) || (r.value > 0 && (r.extra ?? 0) / r.value < 0.02)),
            )
            .slice(0, 5)
            .map((r) => (
              <div className={row + " justify-between"} key={r.label}>
                {r.label} · 노출 {r.value}회 · 클릭 {r.extra}회
                <Action op="검색어로 만들기" data={{ text: r.label }}>
                  초안 만들기
                </Action>
              </div>
            ))}
        </section>
      )}
      {dates.length > 0 && (
        <section className={panel}>
          <h2>게시 전날과 게시한 날의 방문</h2>
          {[...new Set(s.posts.filter((p) => p.published).map((p) => dateOf(p.published)))].map((d) => (
            <p key={d}>
              {d} · 전날 {dates.find((r) => r.label === addDays(d, -1))?.value ?? "—"} / 당일{" "}
              {dates.find((r) => r.label === d)?.value ?? "—"}
            </p>
          ))}
        </section>
      )}
      {[...new Set(rows.map((r) => r.group))].map((group) => (
        <section className={panel} key={group}>
          <h2 className={sub}>{group ?? "계정 현황"}</h2>
          {group?.startsWith("날짜별") && rows.filter((r) => r.group === group).length > 1 ? (
            <LineChart
              name={group.split(" /")[0]}
              points={rows
                .filter((r) => r.group === group)
                .map((r) => ({ date: r.label, value: r.value }))
                .sort((a, b) => a.date.localeCompare(b.date))}
              marks={s.posts.flatMap((p) => (p.published ? [dateOf(p.published)] : []))}
            />
          ) : (
            <Bars rows={rows.filter((r) => r.group === group)} />
          )}
        </section>
      ))}
      {social && (
        <section className={panel}>
          <h2 className={sub}>팔로워 연령대</h2>
          {connected && ages?.rows.length ? (
            <Bars rows={ages.rows} />
          ) : (
            <p className={muted}>
              {connected
                ? ages?.reason ?? "아직 수집한 자료가 없습니다. 팔로워가 100명 이상일 때 제공됩니다."
                : "계정을 연결하면 팔로워가 100명 이상일 때 연령대를 볼 수 있습니다."}
            </p>
          )}
        </section>
      )}
      {!!s.audience[v]?.length && (
        <section className={panel}>
          <h2>날짜별 팔로워</h2>
          <Bars rows={s.audience[v]!} />
        </section>
      )}
    </>
  );
}
const periods = ["24시간", "1주", "2주", "전체", "직접 선택"] as const;
const filters = ["전체 채널", ...channels] as const;
export function Stats() {
  const { s, now } = useSpace();
  const [period, pick] = useState<(typeof periods)[number]>("1주");
  const [filter, set] = useState<(typeof filters)[number]>("전체 채널");
  const [from, start] = useState(addDays(dateOf(now), -6)),
    [to, end] = useState(dateOf(now));
  const left =
    period === "전체"
      ? 0
      : period === "직접 선택"
        ? Date.parse(from + "T00:00+09:00")
        : now - day * (period === "24시간" ? 1 : period === "1주" ? 7 : 14);
  const right = period === "직접 선택" ? Date.parse(to + "T00:00+09:00") + day : now + 1;
  const all = s.posts.filter((p) => p.published && (filter === "전체 채널" || filter === p.channel));
  const [metric, choose] = useState<"views" | "replies" | "likes" | "shares">("views");
  const ps = all.filter((p) => Date.parse(p.published!) >= left && Date.parse(p.published!) < right);
  const prior = all.filter((p) => Date.parse(p.published!) >= left - (right - left) && Date.parse(p.published!) < left);
  const sum = (key: "views" | "replies", rows = ps) =>
    rows.some((p) => p.latest) ? rows.reduce((a, p) => a + (p.latest?.[key] ?? 0), 0) : null;
  return (
    <>
      <h1 className={title}>게시물 성과</h1>
      <div className={row}>
        <Segment
          label="채널"
          options={filters}
          value={filter}
          onChange={(v) => {
            set(v);
            choose("views");
          }}
        />
        <select aria-label="기간" className={quietButton} value={period} onChange={(e) => pick(e.target.value as typeof period)}>
          {periods.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>
      {period === "직접 선택" && (
        <div className={row}>
          <input
            aria-label="시작일"
            type="date"
            value={from}
            max={to}
            onChange={(e) => start(e.target.value)}
            className={quietButton}
          />
          <input
            aria-label="종료일"
            type="date"
            value={to}
            min={from}
            onChange={(e) => end(e.target.value)}
            className={quietButton}
          />
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        {[
          ["게시물", ps.length, prior.length],
          ["조회수", sum("views"), sum("views", prior)],
          ["답글·댓글", sum("replies"), sum("replies", prior)],
        ].map(([label, num, prev]) => (
          <section key={label} className="rounded-xl border border-line bg-raised p-3">
            <h2>{label}</h2>
            <strong className="my-2 block text-2xl">{num ?? "—"}</strong>
            {!["24시간", "전체"].includes(period) && <p className={muted}>이전 {prev ?? "—"}</p>}
          </section>
        ))}
      </div>
      <p className={muted}>
        게시일 기준으로 수치가 있는 {ps.filter((p) => p.latest).length}개만 합산합니다. 게시한 지 72시간이 안 된 글은 막대를 옅게 표시하고 중앙값 계산에서 뺍니다.
      </p>
      <select
        aria-label="게시물별 지표"
        className={quietButton}
        value={metric}
        onChange={(e) => choose(e.target.value as typeof metric)}
      >
        <option value="views">조회수</option>
        <option value="replies">답글·댓글</option>
        {filter !== "전체 채널" && (
          <>
            <option value="likes">좋아요</option>
            <option value="shares">공유</option>
          </>
        )}
      </select>
      {!ps.length && <p>이 기간에 게시한 글이 없습니다.</p>}
      {ps.map((p) => (
        <div key={p.id} className={now - Date.parse(p.published!) < day * 3 ? "opacity-60" : ""}>
          <p>
            {p.channel} · {p.text.slice(0, 46)} · {p.latest?.[metric] ?? "—"}
          </p>
          <div
            className="mt-2 h-2 rounded bg-chart"
            style={{ width: ((p.latest?.[metric] ?? 0) / Math.max(1, ...ps.map((p) => p.latest?.[metric] ?? 0))) * 100 + "%" }}
          />
        </div>
      ))}
      {channels
        .filter((c) => filter === "전체 채널" || filter === c)
        .map((c) => {
          const { done, weeks, goal } = streak(s, c, dateOf(now));
          return (
            <section className={panel} key={c}>
              <h2>
                <ChannelName channel={c} /> · 이번 주 {done} / {goal}개 · {weeks}주 연속
              </h2>
              <p>유형별 72시간 중앙값</p>
              {breakdown(ps, c).map((g) => (
                <p key={g.kind}>
                  {kindLabel(g.kind)} · {g.count}건 · 조회 {g.views} · 답글·댓글 {g.replies}
                </p>
              ))}
            </section>
          );
        })}
      <div className={row}>
        <Action op="리포트" data={{ kind: "월간" }}>
          최근 30일 리포트
        </Action>
        <Action op="리포트" data={{ kind: "분기" }}>
          최근 90일 리포트
        </Action>
      </div>
      {s.reports.map((n) => (
        <section className={panel} key={n.id}>
          <h2>
            {kindLabel(n.kind)} · {stamp(n.at)}
          </h2>
          <p className="whitespace-pre-line">{n.text}</p>
        </section>
      ))}
    </>
  );
}
export function Insight() {
  const { s, ai } = useSpace();
  const answers = useStableRows(s.advice.slice(1));
  return (
    <>
      <h1 className={title}>3일 성과 분석</h1>
      {channels.map((c) => {
        const best = breakdown(s.posts, c)[0];
        return (
          <section key={c} className={panel}>
            <ChannelName channel={c} />
            {best && (
              <p>
                {kindLabel(best.kind)} {best.count}건 · 조회수 중앙값 {best.views}회 · 답글·댓글 {best.replies}개
              </p>
            )}
            <p>
              {!best || best.views < 500 || best.count < 2
                ? "아직 판단하기 이릅니다."
                : "아직 결과를 확신하기 어렵습니다. 같은 유형으로 다른 주제를 다뤄 보세요."}{" "}
              2~4주 동안 반응을 더 모아 보세요.
            </p>
          </section>
        );
      })}
      <p className={muted}>
        집계가 끝난 뒤 결과를 판단합니다(순차 검정 연구, F22). 반응이 좋았던 유형과 새 유형을 섞어서 시험합니다(S28). 70:30은 처음 시험할 때 쓰는 비율입니다.
      </p>
      <Action op="일주일 초안" primary>
        후속 콘텐츠 만들기
      </Action>
      <section className={panel}>
        <h2>마케팅 질문</h2>
        {!ai && <p className={muted}>AI 연동 전에는 게시 기록과 질문 유형에 맞는 기본 안내를 보여 줍니다.</p>}
        <Form op="질문" button="질문하기" reset>
          <textarea className={field} name="text" placeholder="어떤 점이 궁금하세요?" required maxLength={500} />
        </Form>
      </section>
      <section className={panel}>
        <h2>최근 답변</h2>
        <div className="h-44 overflow-y-auto whitespace-pre-line" tabIndex={0}>
          {s.advice[0] ? (
            <div key={s.advice[0].id} className="space-y-2">
              <h3 className={sub}>{kindLabel(s.advice[0].kind)}</h3>
              <p>{s.advice[0].text}</p>
            </div>
          ) : <p className={muted}>아직 답변이 없습니다.</p>}
        </div>
      </section>
      <h2 className={sub}>다음 달 전략</h2>
      <StrategyDrafts />
      {s.strategies.map((n, i) => (
        <div key={n.id} className={panel}>
          <h2>
            v{s.strategies.length - i} · {stamp(n.at)} {i === 0 && "· 적용 중"}
          </h2>
          <p className="whitespace-pre-line">{n.text}</p>
          {n.reason && <p className={muted}>근거 · {n.reason}</p>}
        </div>
      ))}
      {answers.rows.length > 0 && <h2 className={sub}>이전 답변</h2>}
      {answers.rows.map((n) => (
        <article key={n.id} className={panel}>
          <h2>{kindLabel(n.kind)}</h2>
          <p className="whitespace-pre-line">{n.text}</p>
        </article>
      ))}
    </>
  );
}
