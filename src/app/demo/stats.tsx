"use client";

import Link from "next/link";
import { useState } from "react";
import type { Channel } from "@/lib/post-check";
import { ChannelMark, ChannelName } from "./channel";
import { addDays, byApproach, dayLabel, median, NOW, PROFILE_LINK, TODAY, type Metrics } from "./data";
import { ticksFor } from "./line-chart";
import { PostDialog } from "./post-dialog";
import { Segment } from "./segment";
import { useDemo } from "./store";

const PERIODS = ["24시간", "1주", "2주", "전체", "기간 선택"] as const;
type Period = (typeof PERIODS)[number];
type Range = { from: string; to: string };

// 채널 색은 어느 화면에서나 같다.
const BARS: Record<Channel, { solid: string; counting: string; active: string }> = {
  스레드: { solid: "bg-chart", counting: "bg-chart/40", active: "group-hover:bg-chart-active group-focus-visible:bg-chart-active" },
  인스타그램: {
    solid: "bg-chart-instagram",
    counting: "bg-chart-instagram/40",
    active: "group-hover:bg-chart-instagram-active group-focus-visible:bg-chart-instagram-active",
  },
};

/** 고른 기간의 시작과 끝. days 는 바로 앞 같은 길이의 기간과 비교할 때 쓴다. */
function rangeOf(period: Period, custom: Range): Range & { days?: number } {
  if (period === "전체") return { from: "", to: NOW };
  // 24시간은 앞 게시물과 쌓인 시간이 달라 비교하지 않는다.
  if (period === "24시간") return { from: `${addDays(TODAY, -1)}${NOW.slice(10)}`, to: NOW };
  const days = period === "1주" ? 7 : period === "2주" ? 14 : (Date.parse(custom.to) - Date.parse(custom.from)) / 86_400_000 + 1;
  const { from, to } = period === "기간 선택" ? custom : { from: addDays(TODAY, 1 - days), to: TODAY };
  return { from: `${from}T00:00`, to: `${to}T23:59`, days };
}
const CHANNEL_LIST = ["스레드", "인스타그램"] as const;
const dateField = "min-h-11 rounded-lg border border-line-strong bg-page px-2.5 text-base text-ink outline-none focus:border-focus sm:min-h-8 sm:text-sm";

type Metric = keyof Metrics;
const CHANNELS = ["전체 채널", "스레드", "인스타그램"] as const;
type View = (typeof CHANNELS)[number];
/** 두 채널에서 똑같이 셀 수 있는 것만 함께 본다. 인스타그램은 게시물마다 클릭과 가입을 알 수 없다. */
const METRICS: Record<View, [Metric, string][]> = {
  "전체 채널": [["views", "조회수"], ["replies", "답글·댓글"]],
  스레드: [["views", "조회수"], ["replies", "답글"], ["clicks", "링크 클릭"], ["signups", "가입"]],
  인스타그램: [["views", "조회수"], ["replies", "댓글"]],
};

export function Stats() {
  const { posts: all } = useDemo();
  const [period, setPeriod] = useState<Period>("전체");
  const [custom, setCustom] = useState<Range>({ from: addDays(TODAY, -29), to: TODAY });
  const [channel, setChannel] = useState<View>("전체 채널");
  const [picked, setPicked] = useState<Metric>("views");
  const [activeId, setActiveId] = useState<string>();
  const [openId, setOpenId] = useState<string>();

  const together = channel === "전체 채널";
  const metrics = METRICS[channel];
  const [metric, name] = metrics.find(([key]) => key === picked) ?? metrics[0];
  const measured = all.flatMap((post) => {
    const numbers = post.metrics ?? post.live;
    return (together || post.channel === channel) && post.date <= TODAY && numbers ? [{ ...post, metrics: numbers, counting: !post.metrics }] : [];
  });
  const range = rangeOf(period, custom);
  const within = (from: string, to: string) => measured.filter((post) => `${post.date}T${post.time}` >= from && `${post.date}T${post.time}` <= to);
  const posts = within(range.from, range.to);
  const { days } = range;
  const before = days ? within(`${addDays(range.from.slice(0, 10), -days)}T00:00`, `${addDays(range.from.slice(0, 10), -1)}T23:59`) : [];
  const counting = posts.filter((post) => post.counting).length;
  const sum = (list: typeof posts, key: Metric) => list.reduce((total, post) => total + (post.metrics[key] ?? 0), 0);
  const values = posts.map((post) => post.metrics[metric] ?? 0);
  const top = Math.max(...values, 0);
  const ticks = ticksFor(top);
  const ceiling = ticks[ticks.length - 1] || 1;
  // 채널마다 수치 크기가 달라서 섞은 중앙값은 보여 주지 않는다.
  const approaches = together ? [] : byApproach(posts.filter((post) => !post.counting), (post) => post.metrics?.[metric]);
  const widest = Math.max(...approaches.map((row) => row.value), 1);
  const open = all.find((post) => post.id === openId);

  return (
    <>
      <h1 className="px-1 text-xl font-semibold">게시물 성과</h1>
      <div className="mt-5 flex flex-wrap gap-2">
        <Segment label="기간" options={PERIODS} value={period} onChange={setPeriod} />
        <Segment label="채널" options={CHANNELS} value={channel} onChange={setChannel} mark={(name) => name !== "전체 채널" && <ChannelMark channel={name} />} />
        {period === "기간 선택" && (
          <div className="flex w-full items-center gap-2">
            <input
              type="date"
              aria-label="시작일"
              required
              value={custom.from}
              max={custom.to}
              onChange={({ target: { value } }) => value && value <= custom.to && setCustom({ ...custom, from: value })}
              className={dateField}
            />
            <span aria-hidden className="text-muted">~</span>
            <input
              type="date"
              aria-label="종료일"
              required
              value={custom.to}
              min={custom.from}
              max={TODAY}
              onChange={({ target: { value } }) => value >= custom.from && value <= TODAY && setCustom({ ...custom, to: value })}
              className={dateField}
            />
          </div>
        )}
      </div>

      <div role="group" aria-label="지표" className="mt-4 grid grid-cols-2 border-y border-line sm:flex">
        {metrics.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === metric}
            onClick={() => setPicked(key)}
            className="border-b-2 border-transparent px-3 py-3 text-left transition-colors hover:bg-hover aria-pressed:border-focus sm:min-w-32"
          >
            <span className="block text-muted">{label}</span>
            <span className="block text-xl font-semibold text-ink">{sum(posts, key).toLocaleString()}</span>
            {days && <span className="block text-muted">이전 {period === "기간 선택" ? `${days}일` : period} {sum(before, key).toLocaleString()}</span>}
          </button>
        ))}
      </div>

      <h2 className="mt-8 px-1 font-medium">게시물별 {name}</h2>
      {together && posts.length > 0 && (
        <ul className="mt-2 flex gap-4 px-1">
          {CHANNEL_LIST.map((item) => (
            <li key={item} className="flex items-center gap-1.5">
              <span aria-hidden className={`size-2.5 rounded-sm ${BARS[item].solid}`} />
              {item}
            </li>
          ))}
        </ul>
      )}
      {posts.length === 0 && <p className="mt-3 px-1">이 기간에 게시한 콘텐츠가 없습니다.</p>}
      <div className={`mt-6 flex ${posts.length ? "" : "hidden"}`}>
        <div aria-hidden className="relative h-52 w-9 shrink-0 text-xs text-muted tabular-nums">
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-2 translate-y-1/2" style={{ bottom: `${(tick / ceiling) * 100}%` }}>
              {tick.toLocaleString()}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-52">
            {ticks.map((tick) => (
              <span key={tick} aria-hidden className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(tick / ceiling) * 100}%` }} />
            ))}
            <ul className="relative flex h-full">
              {posts.map((post, index) => {
                const height = `${(values[index] / ceiling) * 100}%`;
                const edge = index < posts.length / 3 ? "left-0" : index >= (posts.length * 2) / 3 ? "right-0" : "left-1/2 -translate-x-1/2";
                return (
                  <li key={post.id} className="relative min-w-0 flex-1">
                    <button
                      type="button"
                      aria-label={`${together ? `${post.channel} ` : ""}${dayLabel(post.date)} ${post.approach}, ${name} ${values[index]}${post.counting ? ", 집계 중" : ""}`}
                      onPointerEnter={() => setActiveId(post.id)}
                      onPointerLeave={() => setActiveId(undefined)}
                      onFocus={() => setActiveId(post.id)}
                      onBlur={() => setActiveId(undefined)}
                      onClick={() => setOpenId(post.id)}
                      className="group absolute inset-0 px-[1px]"
                    >
                      <span className={`absolute inset-x-[1px] bottom-0 mx-auto max-w-6 rounded-t transition-colors ${BARS[post.channel].active} ${BARS[post.channel][post.counting ? "counting" : "solid"]}`} style={{ height }} />
                      {values[index] === top && top > 0 && values.indexOf(top) === index && (
                        <span className="absolute left-1/2 -translate-x-1/2 text-xs whitespace-nowrap text-ink" style={{ bottom: `calc(${height} + 4px)` }}>
                          {top}
                        </span>
                      )}
                    </button>
                    {activeId === post.id && (
                      <div className={`pointer-events-none absolute z-10 w-52 rounded-lg border border-line-strong bg-raised p-2.5 shadow-box ${edge}`} style={{ bottom: `calc(${height} + 8px)` }}>
                        <p className="font-semibold text-ink">{name} {values[index]}{post.counting && <span className="font-normal text-muted"> 집계 중</span>}</p>
                        <p className="text-muted">{together ? `${post.channel}, ` : ""}{post.approach}, {dayLabel(post.date)}</p>
                        <p className="mt-1 line-clamp-2">{post.text.split("\n")[0]}</p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          <div aria-hidden className="mt-1.5 flex text-xs text-muted tabular-nums">
            {posts.map((post, index) => (
              <span key={post.id} className={`min-w-0 flex-1 text-center whitespace-nowrap ${index % 3 ? "max-sm:invisible" : ""}`}>
                {Number(post.date.slice(5, 7))}/{Number(post.date.slice(8))}
              </span>
            ))}
          </div>
        </div>
      </div>

      {counting > 0 && <p className="mt-3 px-1 text-muted">옅은 막대는 게시한 지 3일이 지나지 않아 집계 중인 게시물 {counting}개입니다. 합계에는 포함하지만 중앙값 계산에서는 뺍니다.</p>}

      {together && posts.length > 0 && (
        <>
          <h2 className="mt-10 px-1 font-medium">채널 비교</h2>
          <table className="mt-3 w-full border-y border-line [overflow-wrap:normal] tabular-nums">
            <thead className="text-muted">
              <tr>
                <th scope="col" className="px-1 py-2.5 text-left font-normal">채널</th>
                {["게시물", "조회수", "게시물당 조회수", "게시물당 답글·댓글"].map((title) => (
                  <th key={title} scope="col" className={`py-2.5 pl-2 text-right font-normal last:pr-1 ${title === "조회수" ? "max-sm:hidden" : ""}`}>{title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CHANNEL_LIST.map((item) => {
                const own = posts.filter((post) => post.channel === item);
                const settled = own.filter((post) => !post.counting);
                const middle = (key: Metric) => (settled.length ? median(settled.map((post) => post.metrics[key] ?? 0)).toLocaleString() : "-");
                return (
                  <tr key={item} className="border-t border-line text-ink">
                    <th scope="row" className="px-1 py-3 text-left"><ChannelName channel={item} /></th>
                    <td className="text-right">{own.length}개</td>
                    <td className="text-right max-sm:hidden">{sum(own, "views").toLocaleString()}</td>
                    <td className="text-right">{middle("views")}</td>
                    <td className="pr-1 text-right">{middle("replies")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-3 px-1 text-muted">게시물당 수치는 중앙값입니다. 채널마다 사용자와 노출 방식이 달라 각 채널의 이전 수치와 비교해 보세요.</p>
        </>
      )}

      <h2 className={`mt-10 px-1 font-medium ${approaches.length ? "" : "hidden"}`}>콘텐츠 유형별 {name} 중앙값</h2>
      <ul className="mt-3 space-y-2.5 px-1">
        {approaches.map((row) => (
          <li key={row.approach} className="grid grid-cols-[6.5rem_1fr] items-center gap-3">
            <span>
              <span className="block text-ink">{row.approach}</span>
              <span className="block text-xs text-muted">게시물 {row.posts}개</span>
            </span>
            <span className="flex items-center gap-2">
              <span className={`h-5 rounded-r ${together ? "" : BARS[channel].solid}`} style={{ width: `${(row.value / widest) * 85}%` }} />
              <span className="text-ink tabular-nums">{row.value}</span>
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-8 px-1 text-muted">
        {channel === "인스타그램" ? `인스타그램은 프로필 링크로 집계합니다. 지금까지 클릭 ${PROFILE_LINK.clicks}회, 가입 ${PROFILE_LINK.signups}명입니다. ` : ""}게시 후 3일간의 수치입니다.{" "}
        <Link href="/demo/past" className="underline decoration-line-strong underline-offset-4 hover:text-ink">
          표로 보기
        </Link>
      </p>
      {open && <PostDialog key={open.id} post={open} today={TODAY} onClose={() => setOpenId(undefined)} />}
    </>
  );
}
