"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { primaryButton, quietButton } from "../styles";
import { ChannelName } from "./channel";
import { ClashNotice, useClash } from "./clash-notice";
import { dayLabel, timeLabel } from "./data";
import { issuesOf, PostEditor, PostPicture, WhenFields, type Draft } from "./post-editor";
import { useDemo, type DemoPost } from "./store";

/** 글 하나를 크게 본다. 아직 안 올라간 글은 내용과 시간을 바꾸거나 예약을 취소할 수 있다. */
export function PostDialog({ post, today, onClose }: { post: DemoPost; today: string; onClose: () => void }) {
  const { nameOf } = useDemo();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const scheduled = post.date > today;

  return (
    <dialog
      ref={ref}
      aria-labelledby="post-title"
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && ref.current?.close()}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg rounded-xl border border-line-strong bg-raised text-body shadow-box backdrop:bg-black/60"
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="mr-auto">
            <h2 id="post-title" className="text-base font-semibold">{post.approach}</h2>
            <p className="flex flex-wrap items-center gap-x-2 text-muted">
              <ChannelName channel={post.channel} />
              {dayLabel(post.date)} {timeLabel(post.time)}
            </p>
            {scheduled ? post.by && <p className="text-muted">{nameOf(post.by)}님이 예약</p> : <p className="text-muted">올린 사람 {nameOf(post.by)}</p>}
          </div>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className={`${quietButton} border-transparent px-2`}>
            <X aria-hidden className="size-4" />
          </button>
        </div>
        <div className="mt-4">{scheduled ? <EditScheduled post={post} today={today} close={() => ref.current?.close()} /> : <Published post={post} />}</div>
      </div>
    </dialog>
  );
}

function Published({ post }: { post: DemoPost }) {
  const metrics = post.metrics ?? post.live;
  const numbers = [
    ["조회수", metrics?.views],
    [post.channel === "인스타그램" ? "댓글" : "답글", metrics?.replies],
    ["링크 클릭", metrics?.clicks],
    ["가입", metrics?.signups],
  ] as const;
  return (
    <>
      <p className="text-base leading-relaxed whitespace-pre-line text-ink">{post.text}</p>
      {post.image && (
        <div className="mt-3">
          <PostPicture image={post.image} text={post.text} />
        </div>
      )}
      {!post.metrics && <p className="mt-5 text-muted">{metrics ? "아직 집계 중이에요. 게시 후 3일이 지나면 수치가 확정돼요." : "게시 후 3일이 지나면 성과를 확인할 수 있습니다."}</p>}
      {metrics && (
        <dl className="mt-3 flex gap-8 border-t border-line pt-3">
          {numbers.map(([label, value]) =>
            value === undefined ? null : (
              <div key={label}>
                <dt className="text-muted">{label}</dt>
                <dd className="text-base font-semibold text-ink">{value}</dd>
              </div>
            ),
          )}
        </dl>
      )}
    </>
  );
}

function EditScheduled({ post, today, close }: { post: DemoPost; today: string; close: () => void }) {
  const { changePost } = useDemo();
  const [draft, setDraft] = useState<Draft>({ channel: post.channel, text: post.text, image: post.image });
  const [when, setWhen] = useState({ date: post.date, time: post.time });
  const { clash, freeTime } = useClash({ channel: post.channel, ...when }, post.id);
  const ready = draft.text.trim() && when.date > today && when.time && issuesOf(draft).length === 0;

  return (
    <>
      <WhenFields {...when} min={today} onChange={setWhen} />
      {clash && <ClashNotice clash={clash} freeTime={freeTime} onMove={(time) => setWhen({ ...when, time })} />}
      <div className="mt-3">
        <PostEditor draft={draft} onChange={setDraft} revised={post.revised} />
      </div>
      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={() => {
            changePost(post.id, { status: "canceled" });
            close();
          }}
          className={`${quietButton} mr-auto`}
        >
          예약 취소
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={() => {
            changePost(post.id, { text: draft.text, image: draft.image, ...when });
            close();
          }}
          className={primaryButton}
        >
          저장
        </button>
      </div>
    </>
  );
}
