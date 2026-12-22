"use client";

import { Check, LoaderCircle, Sparkles, Undo2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { quietButton } from "../styles";
import { ChannelName } from "./channel";
import { useDemo } from "./store";

/** 제외한 초안을 사유와 함께 모아 본다. 되살리면 초안 검토로 돌아간다. */
export function ExcludedPosts() {
  const { demo, excluded, changePost, rewrite } = useDemo();
  const [restored, setRestored] = useState(false);
  return (
    <>
      <h1 className="px-1 text-xl font-semibold">제외한 콘텐츠 {excluded.length}개</h1>
      <p className="mt-1.5 px-1 text-muted">AI가 새 초안을 만들 때 제외한 콘텐츠와 사유를 함께 확인합니다.</p>
      {excluded.length > 0 && (
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {excluded.map((post) => (
            <li key={post.id} className="px-1 py-4">
              <div className="flex flex-wrap items-center gap-x-2 text-muted">
                <ChannelName channel={post.channel} />
                {post.approach}
              </div>
              <p className="mt-2 text-base leading-relaxed whitespace-pre-line text-ink">{post.text}</p>
              <p className="mt-3">
                <span className="text-muted">제외 사유</span> {demo.changes[post.id]?.reason}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div role="status" className="flex min-h-9 items-center gap-2 empty:hidden">
                  {demo.rewrites[post.id] === "making" && (
                    <>
                      <LoaderCircle aria-hidden className="size-4 text-muted motion-safe:animate-spin" />
                      다시 쓰고 있어요
                    </>
                  )}
                  {demo.rewrites[post.id] === "done" && (
                    <>
                      <Check aria-hidden className="size-4 text-ok" />
                      초안이 준비됐어요
                      <Link href="/demo/drafts" className={quietButton}>
                        초안 보기
                      </Link>
                    </>
                  )}
                </div>
                {post.revised && !demo.rewrites[post.id] && (
                  <button type="button" aria-label={`${post.approach} 사유 반영해 다시 쓰기`} onClick={() => rewrite(post)} className={`${quietButton} gap-1.5`}>
                    <Sparkles aria-hidden className="size-4" />
                    사유 반영해 다시 쓰기
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`${post.approach} 다시 포함하기`}
                  onClick={() => {
                    changePost(post.id, { status: undefined, reason: undefined });
                    setRestored(true);
                  }}
                  className={`${quietButton} gap-1.5`}
                >
                  <Undo2 aria-hidden className="size-4" />
                  다시 포함하기
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-4 px-1 empty:hidden">
        {restored && (
          <>
            초안으로 되돌렸습니다.{" "}
            <Link href="/demo/drafts" className="font-medium text-ink underline decoration-line-strong underline-offset-4">
              초안 검토로 이동
            </Link>
          </>
        )}
      </p>
    </>
  );
}
