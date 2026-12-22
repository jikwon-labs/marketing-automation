"use client";

import { CalendarClock, CalendarPlus, PencilLine, SquarePen } from "lucide-react";
import { useState } from "react";
import { ChannelName } from "./channel";
import { ACTIVITIES, dayLabel, NOW, timeLabel, TODAY } from "./data";
import { PostDialog } from "./post-dialog";
import { useDemo } from "./store";

const ICONS = { "초안 작성": SquarePen, "콘텐츠 수정": PencilLine, "캘린더 일정 등록": CalendarPlus, "게시 시간 변경": CalendarClock };

/** 팀원 한 명이 한 일을 날짜별로 보여 준다. 누르면 그 콘텐츠가 열린다. */
export function MemberActivity() {
  const { demo, nameOf, posts } = useDemo();
  const [openId, setOpenId] = useState<string>();
  const email = demo.member ?? demo.members[0];
  const booked = demo.own.flatMap((post) =>
    post.by ? [{ member: post.by, date: TODAY, time: NOW.slice(11), action: "캘린더 일정 등록" as const, postId: post.id, detail: `${dayLabel(post.date)} ${timeLabel(post.time)} 게시 예정` }] : [],
  );
  const activities = [...booked, ...ACTIVITIES].filter((activity) => activity.member === email);
  const open = posts.find((post) => post.id === openId);

  if (!email) return <h1 className="px-1 text-xl font-semibold">아직 함께하는 팀원이 없습니다</h1>;
  return (
    <>
      <h1 className="px-1 text-xl font-semibold">{nameOf(email)}</h1>
      {nameOf(email) !== email && <p className="px-1 text-muted">{email}</p>}
      <p className="mt-1.5 px-1 text-muted">
        {activities[0] ? `마지막 활동 ${dayLabel(activities[0].date)} ${timeLabel(activities[0].time)}` : "아직 활동이 없습니다. 팀원이 작업을 시작하면 여기에 표시됩니다."}
      </p>
      {[...new Set(activities.map((activity) => activity.date))].map((date) => (
        <section key={date} className="mt-6">
          <h2 className="px-1 font-medium text-muted">{date === TODAY ? "오늘" : dayLabel(date)}</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {activities.filter((activity) => activity.date === date).map(({ action, time, postId, detail }) => {
              const Icon = ICONS[action];
              const post = posts.find((other) => other.id === postId);
              return (
                <li key={time}>
                  <button type="button" disabled={!post} onClick={() => setOpenId(postId)} className="flex w-full gap-3 px-1 py-3 text-left transition-colors enabled:hover:bg-hover">
                    <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-3">
                        <span className="font-medium text-ink">{action}</span>
                        <span className="ml-auto shrink-0 text-muted">{timeLabel(time)}</span>
                      </span>
                      <span className="mt-0.5 block truncate">{post ? post.text.split("\n")[0] : "예약이 취소된 콘텐츠"}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 text-muted">
                        {post && <ChannelName channel={post.channel} />}
                        {detail}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {open && <PostDialog key={open.id} post={open} today={TODAY} onClose={() => setOpenId(undefined)} />}
    </>
  );
}
