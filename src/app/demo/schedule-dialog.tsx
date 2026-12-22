"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { quietButton } from "../styles";
import { CalendarBoard } from "./calendar";
import { ChannelName } from "./channel";
import { dayLabel, timeLabel, TODAY } from "./data";
import { PostPicture } from "./post-editor";
import { useDemo } from "./store";

/** 글을 쓰다가 다른 일정을 캘린더로 확인한다. 보기만 하고 고치지는 않는다. */
export function ScheduleDialog({ focusId, onClose }: { focusId: string; onClose: () => void }) {
  const { nameOf, posts } = useDemo();
  const ref = useRef<HTMLDialogElement>(null);
  const [openId, setOpenId] = useState(focusId);
  const open = posts.find((post) => post.id === openId);
  const [month, setMonth] = useState((open?.date ?? TODAY).slice(0, 7));
  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="schedule-title"
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && ref.current?.close()}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-6xl rounded-xl border border-line-strong bg-raised text-body shadow-box backdrop:bg-black/60"
    >
      <div className="p-4">
        <div className="flex items-center">
          <h2 id="schedule-title" className="mr-auto text-base font-semibold">예약된 콘텐츠</h2>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className={`${quietButton} border-transparent px-2`}>
            <X aria-hidden className="size-4" />
          </button>
        </div>
        <div className="mt-3 grid gap-5 lg:grid-cols-[17rem_1fr]">
          {open && (
            <section aria-label="선택한 콘텐츠" className="min-w-0 border-b border-line pb-5 lg:border-r lg:border-b-0 lg:pr-5 lg:pb-0">
              <p className="flex flex-wrap items-center gap-x-2">
                <ChannelName channel={open.channel} />
                {open.approach}
              </p>
              <p className="mt-1 text-muted">{dayLabel(open.date)} {timeLabel(open.time)}</p>
              {open.by && <p className="text-muted">{nameOf(open.by)}님이 {open.date > TODAY ? "예약" : "업로드"}</p>}
              <p className="mt-3 text-base leading-relaxed whitespace-pre-line text-ink">{open.text}</p>
              {open.image && (
                <div className="mt-3">
                  <PostPicture image={open.image} text={open.text} />
                </div>
              )}
            </section>
          )}
          <div className="min-w-0">
            <CalendarBoard posts={posts} today={TODAY} month={month} onMonth={setMonth} selectedId={openId} onOpen={setOpenId} />
          </div>
        </div>
      </div>
    </dialog>
  );
}
