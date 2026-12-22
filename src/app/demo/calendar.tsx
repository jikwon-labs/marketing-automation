"use client";

import { Check, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useState } from "react";
import { WEEKDAYS } from "@/lib/cadence";
import { quietButton } from "../styles";
import { ChannelMark } from "./channel";
import { addDays, dayLabel, POSTS, timeLabel, TODAY, weekday } from "./data";
import { PostDialog } from "./post-dialog";
import { PostsHeader } from "./posts-header";
import { Segment } from "./segment";
import { useDemo, type DemoPost } from "./store";

const CHANNELS = ["전체 채널", "스레드", "인스타그램"] as const;

function moveMonth(month: string, by: number) {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index - 1 + by, 1)).toISOString().slice(0, 7);
}

/** 그달이 들어가는 주를 월요일부터 모두 채운다. */
function daysOf(month: string) {
  const first = `${month}-01`;
  const last = addDays(`${moveMonth(month, 1)}-01`, -1);
  const start = addDays(first, -weekday(first));
  const days: string[] = [];
  for (let day = start; day <= addDays(last, 6 - weekday(last)); day = addDays(day, 1)) days.push(day);
  return days;
}

/** 올린 글과 올릴 글을 하나도 접지 않고 보여 준다. */
export function Calendar({ justScheduled = false }: { justScheduled?: boolean }) {
  const { demo, drafts, posts: all, changePost } = useDemo();
  let posts = all;
  let today = TODAY;
  if (justScheduled) {
    const approved = drafts(demo.batch).filter((post) => demo.changes[post.id]?.status === "approved");
    const ids = new Set((approved.length ? approved : POSTS[demo.batch]).map((post) => post.id));
    if (demo.batch === "next") POSTS.first.forEach((post) => ids.add(post.id));
    posts = all.filter((post) => ids.has(post.id));
    today = demo.batch === "first" ? "2026-12-22" : "2026-12-30";
  }

  const [month, setMonth] = useState(justScheduled && demo.batch === "first" ? "2026-12" : "2027-01");
  const [openId, setOpenId] = useState<string>();
  const open = posts.find((post) => post.id === openId);
  const canceled = !justScheduled && Object.entries(demo.changes).find(([, change]) => change.status === "canceled")?.[0];
  const waiting = posts.filter((post) => post.date > today).length;

  return (
    <>
      <PostsHeader title={justScheduled ? `콘텐츠 ${waiting}개를 예약했습니다` : `예약된 콘텐츠 ${waiting}개`} />
      <div className="mt-5">
        <CalendarBoard posts={posts} today={today} month={month} onMonth={setMonth} onOpen={setOpenId} />
      </div>
      {canceled && (
        <p role="status" className="mt-4 flex items-center gap-3 px-1">
          예약이 취소되었습니다.
          <button type="button" onClick={() => changePost(canceled, { status: undefined })} className={quietButton}>
            실행 취소
          </button>
        </p>
      )}
      {open && <PostDialog key={open.id} post={open} today={today} onClose={() => setOpenId(undefined)} />}
    </>
  );
}

type BoardProps = { posts: DemoPost[]; today: string; month: string; onMonth: (month: string) => void; selectedId?: string; onOpen: (id: string) => void };

/** 한 달 치 달력. 캘린더 화면과 보기 전용 창이 함께 쓴다. */
export function CalendarBoard({ posts: all, today, month, onMonth, selectedId, onOpen }: BoardProps) {
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>("전체 채널");
  const posts = all.filter((post) => channel === "전체 채널" || post.channel === channel);
  const days = daysOf(month);
  const shown = posts.filter((post) => post.date >= days[0] && post.date <= days[days.length - 1]);
  const [year, monthNumber] = month.split("-").map(Number);
  return (
    <>
      <div className="mb-3">
        <Segment label="채널" options={CHANNELS} value={channel} onChange={setChannel} mark={(name) => name !== "전체 채널" && <ChannelMark channel={name} />} />
      </div>
      <div className="flex items-center gap-1">
        <h2 className="mr-auto px-1 font-medium">
          {year}년 {monthNumber}월
        </h2>
        <button type="button" aria-label="이전 달" onClick={() => onMonth(moveMonth(month, -1))} className={`${quietButton} px-2`}>
          <ChevronLeft aria-hidden className="size-4" />
        </button>
        <button type="button" aria-label="다음 달" onClick={() => onMonth(moveMonth(month, 1))} className={`${quietButton} px-2`}>
          <ChevronRight aria-hidden className="size-4" />
        </button>
      </div>

      {/* 넓은 화면은 달력, 좁은 화면은 글이 있는 날만 */}
      <table className="mt-3 hidden w-full table-fixed border-collapse lg:table">
        <thead>
          <tr>
            {WEEKDAYS.map((name) => (
              <th key={name} scope="col" className="px-2 pb-1.5 text-left font-normal text-muted">{name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: days.length / 7 }, (_, week) => (
            <tr key={days[week * 7]}>
              {days.slice(week * 7, week * 7 + 7).map((day) => (
                <td key={day} className="h-28 border border-line p-1 align-top">
                  <span
                    aria-label={dayLabel(day)}
                    aria-current={day === today ? "date" : undefined}
                    className={`mb-0.5 inline-flex size-6 items-center justify-center rounded-md tabular-nums aria-[current=date]:bg-accent aria-[current=date]:text-white ${day.startsWith(month) ? "" : "text-muted/60"}`}
                  >
                    {Number(day.slice(8))}
                  </span>
                  {posts.filter((post) => post.date === day).map((post, _, sameDay) => (
                    <CalendarPost key={post.id} post={post} crowded={sameDay.length > 1} scheduled={post.date > today} selected={post.id === selectedId} onOpen={() => onOpen(post.id)} />
                  ))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-3 space-y-4 lg:hidden">
        {[...new Set(shown.map((post) => post.date))].map((day) => (
          <li key={day}>
            <p className="mb-1 px-1 text-muted">{dayLabel(day)}{day === today ? ", 오늘" : ""}</p>
            {shown.filter((post) => post.date === day).map((post) => (
              <CalendarPost key={post.id} post={post} scheduled={post.date > today} selected={post.id === selectedId} onOpen={() => onOpen(post.id)} />
            ))}
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="mt-4 px-1">이 달에는 {channel === "전체 채널" ? "" : `${channel} `}콘텐츠가 없습니다.</p>}
    </>
  );
}

function CalendarPost({ post, crowded, scheduled, selected, onOpen }: { post: DemoPost; crowded?: boolean; scheduled: boolean; selected?: boolean; onOpen: () => void }) {
  const Icon = scheduled ? Clock : Check;
  return (
    <button
      type="button"
      aria-current={selected || undefined}
      onClick={onOpen}
      className={`mt-1 block w-full rounded-md border p-2 text-left transition-colors hover:bg-hover lg:p-1.5 lg:text-xs lg:leading-snug aria-[current=true]:border-focus aria-[current=true]:bg-accent/25 ${scheduled ? "border-line-strong bg-raised" : "border-transparent bg-raised/50"}`}
    >
      <span className="flex items-center gap-1.5 text-muted lg:gap-1">
        <Icon aria-label={scheduled ? "예약됨" : "게시됨"} className={`size-3.5 shrink-0 ${scheduled ? "" : "text-ok"}`} />
        <ChannelMark channel={post.channel} />
        {/* 달력 칸은 좁아서 채널 이름을 표시로만 보여 준다. */}
        <span className="font-medium text-body lg:sr-only">{post.channel}</span>
        <span className="whitespace-nowrap">{timeLabel(post.time)}</span>
      </span>
      <span className={`mt-0.5 ${crowded ? "line-clamp-2" : "line-clamp-3"} ${scheduled ? "text-ink" : ""}`}>{post.text.replace(/\n+/g, " ")}</span>
    </button>
  );
}
