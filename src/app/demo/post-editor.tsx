"use client";

import { ArrowUp, CircleAlert, ImagePlus, LayoutTemplate } from "lucide-react";
import Image from "next/image";
import { checkPost, POST_LIMITS, postLength, type Channel } from "@/lib/post-check";
import { quietButton } from "../styles";
import { Segment } from "./segment";
import type { PostImage } from "./store";

export type Draft = { channel: Channel; text: string; image?: PostImage };
export const issuesOf = ({ channel, text, image }: Draft) => checkPost(channel, text, Boolean(image));

const LOOKS = { 다크: "bg-side text-ink border border-line-strong", 라이트: "bg-ink text-page", 컬러: "bg-accent text-white" };

export function PostPicture({ image, text }: { image: PostImage; text: string }) {
  if (image.kind === "file") {
    return <Image unoptimized src={image.url} alt="업로드한 이미지" width={176} height={220} className="aspect-4/5 w-44 rounded-lg object-cover" />;
  }
  return (
    <div role="img" aria-label="텍스트로 만든 카드 이미지" className={`flex aspect-4/5 w-44 items-center rounded-lg p-5 ${LOOKS[image.look]}`}>
      <p className="line-clamp-6 text-base leading-snug font-semibold">{text.split("\n")[0] || "첫 문장이 카드에 들어가요"}</p>
    </div>
  );
}

/** 글, 사진, 게시 전 검사를 한곳에서 고친다. 문제는 있을 때만 보인다. */
export function PostEditor({ draft, onChange, revised }: { draft: Draft; onChange: (draft: Draft) => void; revised?: string }) {
  const { channel, text, image } = draft;
  const length = postLength(channel, text);
  const limit = POST_LIMITS[channel].length;

  return (
    <div>
      <div className="rounded-lg border border-line-strong bg-page focus-within:border-focus">
        <textarea
          aria-label="콘텐츠 내용"
          placeholder="게시할 내용을 입력해 주세요."
          value={text}
          onChange={(event) => onChange({ ...draft, text: event.target.value })}
          className="field-sizing-content block max-h-80 min-h-28 w-full resize-none bg-transparent px-3 pt-2.5 text-base leading-relaxed text-ink outline-none"
        />
        <p className={`px-3 pb-2 text-right tabular-nums ${length > limit ? "text-danger" : "text-muted"}`}>
          {length.toLocaleString()} / {limit.toLocaleString()}
        </p>
      </div>
      {revised && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onChange({ ...draft, text: revised });
          }}
          className="mt-2 flex items-center gap-2 rounded-lg border border-line p-1.5 focus-within:border-focus"
        >
          <input
            aria-label="AI 수정 요청"
            placeholder="어떻게 수정할까요? (예: 더 짧게)"
            className="min-h-11 w-full min-w-0 bg-transparent px-2 text-base text-ink outline-none sm:min-h-8 sm:text-sm"
          />
          <button type="submit" aria-label="수정 요청 보내기" className={`${quietButton} px-2.5`}>
            <ArrowUp aria-hidden className="size-4" />
          </button>
        </form>
      )}
      {image ? (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <PostPicture image={image} text={text} />
          <div className="flex flex-col items-start gap-2">
            {image.kind === "card" && (
              <Segment label="카드 스타일" options={["다크", "라이트", "컬러"]} value={image.look} onChange={(look) => onChange({ ...draft, image: { kind: "card", look } })} />
            )}
            <button type="button" onClick={() => onChange({ ...draft, image: undefined })} className={quietButton}>
              {image.kind === "card" ? "카드 삭제" : "이미지 삭제"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <label className={`${quietButton} cursor-pointer gap-1.5 has-focus-visible:outline-2 has-focus-visible:outline-focus`}>
            <ImagePlus aria-hidden className="size-4" />
            이미지 업로드
            <input
              type="file"
              accept="image/jpeg,image/png"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onChange({ ...draft, image: { kind: "file", url: URL.createObjectURL(file) } });
              }}
            />
          </label>
          <button type="button" onClick={() => onChange({ ...draft, image: { kind: "card", look: "라이트" } })} className={`${quietButton} gap-1.5`}>
            <LayoutTemplate aria-hidden className="size-4" />
            카드 이미지 만들기
          </button>
        </div>
      )}
      <ul role="status" className="mt-3 space-y-2 empty:hidden">
        {issuesOf(draft).map(({ message, fix }) => (
          <li key={message} className="flex flex-wrap items-center gap-2 text-ink">
            <CircleAlert aria-hidden className="size-4 shrink-0 text-warn" />
            <span className="mr-auto">{message}</span>
            {fix && (
              <button type="button" onClick={() => onChange({ ...draft, text: fix.text })} className={quietButton}>
                {fix.label}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

const field = "min-h-11 rounded-lg border border-line-strong bg-page px-2.5 text-base text-ink outline-none focus:border-focus sm:min-h-8 sm:text-sm";

export function WhenFields({ date, time, min, onChange }: { date: string; time: string; min: string; onChange: (when: { date: string; time: string }) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <input type="date" aria-label="게시 날짜" value={date} min={min} required onChange={(event) => onChange({ date: event.target.value, time })} className={field} />
      <input type="time" aria-label="게시 시간" value={time} required onChange={(event) => onChange({ date, time: event.target.value })} className={field} />
    </div>
  );
}
