"use client";

import { useState } from "react";
import { ChannelMark } from "./channel";
import { addDays, dayLabel, LANDINGS, PROFILE_LINK, SITE_VISITS, TODAY, visitsAround } from "./data";
import { GooglePage, Numbers, NumberTable } from "./google-page";
import { LineChart } from "./line-chart";
import { PostDialog } from "./post-dialog";
import { useDemo } from "./store";

/** 게시물을 올린 뒤 웹사이트 방문과 가입이 늘었는지 본다. */
export function Ga4Page() {
  return (
    <GooglePage source="ga4" title="GA4" what="게시 후 웹사이트 방문과 가입이 얼마나 달라졌는지">
      <Visits />
    </GooglePage>
  );
}

function Visits() {
  const { posts: all } = useDemo();
  const [openId, setOpenId] = useState<string>();
  const [activeDate, setActiveDate] = useState<string>();
  const points = SITE_VISITS.map((value, index) => ({ date: addDays(TODAY, index - SITE_VISITS.length), value }));
  const published = all.filter((post) => post.date < TODAY);
  const total = SITE_VISITS.reduce((sum, value) => sum + value, 0);
  const threads = (key: "clicks" | "signups") => published.reduce((sum, post) => sum + ((post.metrics ?? post.live)?.[key] ?? 0), 0);
  const known: [string, number, number][] = [
    ["Google 검색", 296, 9],
    ["스레드", threads("clicks"), threads("signups")],
    ["인스타그램", PROFILE_LINK.clicks, PROFILE_LINK.signups],
    ["다른 사이트", 74, 1],
  ];
  const direct = total - known.reduce((sum, [, visits]) => sum + visits, 0);
  const sources = [...known, ["직접 방문", direct, 6] as [string, number, number]].sort((a, b) => b[1] - a[1]);
  const numbers = [
    ["최근 30분 방문자", 3],
    ["30일간 방문", total],
    ["30일간 가입", sources.reduce((sum, [, , signups]) => sum + signups, 0)],
    ["SNS에서 온 방문", threads("clicks") + PROFILE_LINK.clicks],
    ["SNS에서 온 가입", threads("signups") + PROFILE_LINK.signups],
  ] as const;
  const recent = published.slice(-5).reverse();
  const open = all.find((post) => post.id === openId);

  return (
    <>
      <Numbers items={numbers} />

      {/* PC 에서는 나란히 두고 그래프를 붙잡아 둔다. 목록을 가리킬 때 그래프가 늘 보여야 한다. */}
      <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-8">
        <section className="min-w-0 self-start lg:sticky lg:top-20">
          <h2 className="mb-5 px-1 font-medium">날짜별 방문</h2>
          <LineChart name="방문" points={points} marks={published.map((post) => post.date)} activeDate={activeDate} />
        </section>
        <section className="min-w-0">

          <h2 className="px-1 font-medium">게시 전날과 게시한 날의 방문</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {recent.map((post) => {
              const { before, after } = visitsAround(post.date);
              const { clicks, signups } = post.metrics ?? post.live ?? {};
              return (
                <li key={post.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(post.id)}
                    onPointerEnter={() => setActiveDate(post.date)}
                    onPointerLeave={() => setActiveDate(undefined)}
                    onFocus={() => setActiveDate(post.date)}
                    onBlur={() => setActiveDate(undefined)}
                    className="flex w-full items-center gap-4 px-1 py-3 text-left transition-colors hover:bg-hover"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <ChannelMark channel={post.channel} />
                        <span className="truncate text-ink">{post.text.split("\n")[0]}</span>
                      </span>
                      <span className="mt-0.5 block text-muted">
                        {dayLabel(post.date)}
                        {clicks !== undefined && ` · 이 게시물로 방문 ${clicks}회, 가입 ${signups ?? 0}명`}
                      </span>
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      <span className="block text-ink">{before} → {after}회</span>
                      <span className={after > before ? "text-ok" : "text-muted"}>{after > before ? `+${after - before}` : after - before}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 px-1 text-muted">게시한 날 늘어난 방문이 모두 게시물 때문은 아닙니다. 인스타그램은 프로필 링크로 들어와서 게시물별 방문을 나눌 수 없어요. 최근 수치는 하루 이틀 뒤 바뀔 수 있습니다.</p>
        </section>
      </div>
      <NumberTable title="들어온 경로" columns={["경로", "방문", "가입"]} rows={sources} />
      <NumberTable title="처음 본 페이지" columns={["페이지", "방문", "가입"]} rows={LANDINGS} />
      <p className="mt-3 px-1 text-muted">최근 30일 기준입니다.</p>
      {open && <PostDialog key={open.id} post={open} today={TODAY} onClose={() => setOpenId(undefined)} />}
    </>
  );
}
