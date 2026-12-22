"use client";

import { Check, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { primaryButton } from "../styles";
import { ChannelName } from "./channel";
import { useDemo } from "./store";

export function Making() {
  const { first: posts } = useDemo();
  const [done, setDone] = useState(0);
  const finished = done === posts.length;

  useEffect(() => {
    if (finished) return;
    const timer = setTimeout(() => setDone(done + 1), 900);
    return () => clearTimeout(timer);
  }, [done, finished]);

  return (
    <>
      <div role="status">
        <h1 className="grid px-1 text-xl font-semibold">
          <span aria-hidden={finished} className={`col-start-1 row-start-1 ${finished ? "invisible" : ""}`}>{posts.length}가지 유형의 콘텐츠를 준비하고 있습니다</span>
          <span aria-hidden={!finished} className={`col-start-1 row-start-1 ${finished ? "" : "invisible"}`}>콘텐츠 초안 {posts.length}개가 준비되었습니다</span>
        </h1>
      </div>
      <ul className="mt-5 divide-y divide-line border-y border-line">
        {posts.map((post, index) => (
          <li key={post.id} className="flex min-h-14 items-center gap-3 px-1 py-2">
            {index < done ? (
              <Check aria-hidden className="size-4 text-ok" />
            ) : (
              <LoaderCircle aria-hidden className={`size-4 text-muted ${index === done ? "motion-safe:animate-spin" : "opacity-40"}`} />
            )}
            <span className="min-w-0">
              <span className={`block ${index < done ? "text-ink" : "text-muted"}`}>{post.approach}</span>
              <span className="block text-muted">{post.source}</span>
            </span>
            <span className="ml-auto shrink-0"><ChannelName channel={post.channel} /></span>
          </li>
        ))}
      </ul>
      <MissingDrafts />
      {finished && (
        <div className="mt-5 flex justify-end">
          <Link href="/demo/drafts" className={primaryButton}>
            초안 보기
          </Link>
        </div>
      )}
    </>
  );
}

/** 재료가 없는 유형은 지어내지 않고 비워 둔다. */
export function MissingDrafts() {
  const { missing } = useDemo();
  if (missing.length === 0) return null;
  return (
    <p className="mt-3 px-1 text-muted">
      {missing.map(({ approach }) => approach).join(", ")} 초안은 소재를 추가하면 만들 수 있어요.{" "}
      <Link href="/demo/materials" className="inline-block text-body underline underline-offset-4 hover:text-ink">
        소재 추가하기
      </Link>
    </p>
  );
}
