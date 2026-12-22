"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { primaryButton, quietButton } from "../styles";
import { ChannelMark } from "./channel";
import { ClashNotice, useClash } from "./clash-notice";
import { TODAY } from "./data";
import { issuesOf, PostEditor, WhenFields, type Draft } from "./post-editor";
import { ScheduleDialog } from "./schedule-dialog";
import { Segment } from "./segment";
import { useDemo, useTeamBooking, type Writing } from "./store";

const EMPTY: Writing = { channel: "스레드", text: "", date: "2027-01-24", time: "10:00" };

/**
 * 내가 쓴 글을 직접 올린다. 만들어 준 글과 똑같이 검사하고 캘린더에 넣는다.
 * 쓰는 동안 계속 임시저장한다. example 은 내용을 미리 채운 예시라 저장하지 않고, booking 은 그 사이 팀원의 예약이 들어오는 예시다.
 */
export function WritePost({ example, booking }: { example?: Draft; booking?: Writing }) {
  const { addPost, demo, set } = useDemo();
  const router = useRouter();
  const [writing, setWriting] = useState<Writing>(booking ?? (example ? { ...EMPTY, ...example } : (demo.writing ?? EMPTY)));
  const [viewingId, setViewingId] = useState<string>();
  useTeamBooking(booking);
  const { channel, text, image, date, time } = writing;
  const draft: Draft = { channel, text, image };
  const { clash, freeTime } = useClash(writing);
  const ready = Boolean(text.trim()) && issuesOf(draft).length === 0;
  const change = (next: Partial<Writing>) => {
    const changed = { ...writing, ...next };
    setWriting(changed);
    if (!example) set({ writing: changed });
  };
  const save = (at: { date: string; time: string }) => {
    addPost({ id: `own-${demo.own.length}`, approach: "직접 작성", ...draft, ...at });
    if (!example) set({ writing: undefined });
    router.push("/demo/calendar");
  };

  return (
    <>
      <div className="flex items-baseline gap-3 px-1">
        <h1 className="text-xl font-semibold">새 콘텐츠 작성</h1>
        {!example && demo.writing?.text.trim() && <p className="text-muted">임시저장됨</p>}
      </div>
      <div className="mt-5 rounded-xl border border-line-strong bg-raised p-4 shadow-box">
        <Segment label="게시할 채널" options={["스레드", "인스타그램"]} value={channel} onChange={(channel) => change({ channel })} mark={(channel) => <ChannelMark channel={channel} />} />
        <div className="mt-3">
          <PostEditor draft={draft} onChange={change} />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
          <div className="mr-auto">
            <WhenFields date={date} time={time} min={TODAY} onChange={change} />
          </div>
          <button type="button" disabled={!ready} onClick={() => save({ date: TODAY, time: "18:00" })} className={`${quietButton} disabled:opacity-60`}>
            지금 게시
          </button>
          <button type="button" disabled={!ready || date <= TODAY || !time} onClick={() => save({ date, time })} className={`${primaryButton} min-w-36`}>
            {clash ? "그대로 예약하기" : "예약하기"}
          </button>
        </div>
        {clash && <ClashNotice clash={clash} freeTime={freeTime} saved={!example && Boolean(text.trim())} onOpen={() => setViewingId(clash.id)} onMove={(time) => change({ time })} />}
      </div>
      {viewingId && <ScheduleDialog focusId={viewingId} onClose={() => setViewingId(undefined)} />}
    </>
  );
}
