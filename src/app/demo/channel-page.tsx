"use client";

import Link from "next/link";
import { useState } from "react";
import type { Channel } from "@/lib/post-check";
import { quietButton } from "../styles";
import { ChannelMark } from "./channel";
import { addDays, dayLabel, timeLabel, TODAY } from "./data";
import { LineChart } from "./line-chart";
import { PostDialog } from "./post-dialog";
import { useDemo, type DemoPost } from "./store";

// 어제까지 30일. 지어낸 숫자다.
const VISITS = [6, 9, 14, 12, 18, 15, 9, 11, 21, 34, 28, 19, 16, 13, 22, 17, 24, 31, 20, 15, 27, 18, 14, 12, 16, 10, 13, 29, 23, 19];
const REACH = [12, 18, 22, 96, 61, 34, 25, 19, 16, 21, 118, 74, 42, 30, 24, 20, 17, 22, 19, 15, 23, 18, 26, 109, 68, 39, 27, 21, 18, 24];

/**
 * Meta 가 계정 단위로 내려주는 값만 쓴다(docs/tech/meta-api.md).
 * 스레드는 threads_insights, 인스타그램은 계정 insights 다. 연령대는 둘 다 팔로워 100명부터 나온다.
 */
const CHANNELS: Record<Channel, { followers: number; gained: number; trend: [string, number[]]; numbers: [string, number][]; ages: [string, number][] }> = {
  스레드: {
    followers: 146,
    gained: 38,
    trend: ["프로필 조회수", VISITS],
    numbers: [["좋아요", 412], ["답글", 197], ["리포스트", 26], ["인용", 9], ["링크 클릭", 100]],
    ages: [["18~24세", 21], ["25~34세", 74], ["35~44세", 38], ["45세 이상", 13]],
  },
  인스타그램: {
    followers: 118,
    gained: 12,
    trend: ["도달", REACH],
    numbers: [["프로필 방문", 87], ["좋아요", 64], ["댓글", 11], ["저장", 19], ["공유", 7], ["웹사이트 클릭", 23]],
    ages: [["18~24세", 34], ["25~34세", 58], ["35~44세", 19], ["45세 이상", 7]],
  },
};

/** 연결한 계정 하나의 상태. 게시물 하나하나의 성과는 통계에서 본다. */
export function ChannelPage({ channel }: { channel: Channel }) {
  const { demo, posts: all } = useDemo();
  const [openId, setOpenId] = useState<string>();
  const { followers, gained, trend, numbers, ages } = CHANNELS[channel];
  const [trendName, values] = trend;
  const points = values.map((value, index) => ({ date: addDays(TODAY, index - values.length), value }));
  const posts = all.filter((post) => post.channel === channel);
  const next = posts.filter((post) => post.date > TODAY).slice(0, 3);
  const recent = posts.filter((post) => post.date <= TODAY).slice(-3).reverse();
  const widest = Math.max(...ages.map(([, count]) => count));
  const connected = demo.accounts[channel] !== false;
  const open = posts.find((post) => post.id === openId);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <ChannelMark large channel={channel} />
        <div className="mr-auto">
          <h1 className="text-xl font-semibold">{channel}</h1>
          <p className="flex items-center gap-1.5 text-muted">
            @example_receipt
            <span aria-hidden className={`ml-1 size-2 rounded-full ${connected ? "bg-ok" : "bg-danger"}`} />
            {connected ? "연결됨" : "연결 끊김"}
          </p>
        </div>
        <Link href="/demo/channels" className={quietButton}>
          연결 관리
        </Link>
      </div>

      <dl className="mt-6 flex flex-wrap gap-x-9 gap-y-4 border-y border-line px-1 py-4">
        <div>
          <dt className="text-muted">팔로워</dt>
          <dd className="text-xl font-semibold text-ink">
            {followers} <span className="text-sm font-normal text-ok">30일간 +{gained}</span>
          </dd>
        </div>
        {numbers.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted">{label}</dt>
            <dd className="text-xl font-semibold text-ink">{value.toLocaleString()}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-8 mb-5 px-1 font-medium">날짜별 {trendName}</h2>
      <LineChart name={trendName} points={points} />

      <h2 className="mt-10 px-1 font-medium">팔로워 연령대</h2>
      <ul className="mt-3 space-y-2 px-1">
        {ages.map(([age, count]) => (
          <li key={age} className="grid grid-cols-[5rem_1fr] items-center gap-3">
            <span>{age}</span>
            <span className="flex items-center gap-2">
              <span className="h-4 rounded-r bg-chart" style={{ width: `${(count / widest) * 85}%` }} />
              <span className="text-ink tabular-nums">{count}명</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <PostList title="예약된 콘텐츠" more="/demo/calendar" posts={next} onOpen={setOpenId} />
        <PostList title="최근 게시물" more="/demo/past" posts={recent} onOpen={setOpenId} />
      </div>
      <p className="mt-8 px-1 text-muted">좋아요 등 합계는 최근 30일 기준이며 최대 48시간 늦게 반영될 수 있습니다. 연령대는 팔로워가 100명 이상일 때 표시됩니다.</p>
      {open && <PostDialog key={open.id} post={open} today={TODAY} onClose={() => setOpenId(undefined)} />}
    </>
  );
}

function PostList({ title, more, posts, onOpen }: { title: string; more: string; posts: DemoPost[]; onOpen: (id: string) => void }) {
  return (
    <section className="min-w-0">
      <div className="flex items-baseline px-1">
        <h2 className="mr-auto font-medium">{title}</h2>
        <Link href={more} aria-label={`${title} 전체 보기`} className="text-muted hover:text-ink">전체 보기</Link>
      </div>
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {posts.map((post) => (
          <li key={post.id}>
            <button type="button" onClick={() => onOpen(post.id)} className="block w-full px-1 py-3 text-left transition-colors hover:bg-hover">
              <span className="block truncate text-ink">{post.text.split("\n")[0]}</span>
              <span className="mt-0.5 block text-muted">{dayLabel(post.date)} {timeLabel(post.time)}</span>
            </button>
          </li>
        ))}
        {posts.length === 0 && <li className="px-1 py-3 text-muted">{more === "/demo/calendar" ? "아직 예약한 글이 없습니다." : "아직 게시한 글이 없습니다."}</li>}
      </ul>
    </section>
  );
}
