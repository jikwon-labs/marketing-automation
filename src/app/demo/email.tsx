"use client";

import Link from "next/link";
import { useState } from "react";
import { uniqueRecipients } from "@/lib/mail-recipients";
import { POSTS } from "./data";
import { Segment } from "./segment";
import { useDemo } from "./store";

const KINDS = ["3일 성과 분석", "게시 실패"] as const;
const button = "mt-6 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-medium text-white hover:bg-accent-hover";

/** 받은 편지함에서 보일 메일. 메일은 앱과 달리 밝은 바탕으로 보낸다. */
export function EmailPreview() {
  const { demo } = useDemo();
  const [kind, setKind] = useState<(typeof KINDS)[number]>("3일 성과 분석");
  const result = kind === "3일 성과 분석";
  const posts = POSTS.first.filter((post) => post.channel === "스레드").sort((a, b) => (b.metrics?.replies ?? 0) - (a.metrics?.replies ?? 0));

  return (
    <main className="mx-auto w-full max-w-[37rem] px-4 py-10">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto px-1 text-xl font-semibold">메일 미리보기</h1>
        <Segment label="메일 종류" options={KINDS} value={kind} onChange={setKind} />
      </div>
      <p className="mt-5 px-1 text-muted">받는 사람: {uniqueRecipients(demo.emails).join(", ") || "없음"}</p>
      <p className="mt-1 px-1 font-medium text-ink">
        {result ? `[${demo.project.name}] 질문형 콘텐츠의 반응이 가장 좋았어요` : `[${demo.project.name}] 콘텐츠 1개를 게시하지 못했습니다`}
      </p>
      <article className="mt-4 rounded-xl bg-ink p-6 text-page">
        {result ? (
          <>
            <p className="text-lg font-semibold">질문형·공감형 콘텐츠의 반응이 좋았어요</p>
            <table className="mt-4 w-full tabular-nums">
              <thead>
                <tr className="border-b border-page/20 text-page/70">
                  <th scope="col" className="py-2 text-left font-normal">게시 3일 후</th>
                  {["조회수", "답글", "가입"].map((name) => (
                    <th key={name} scope="col" className="py-2 text-right font-normal">{name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.id} className="border-b border-page/15">
                    <th scope="row" className="py-2 text-left font-medium">{post.approach}</th>
                    <td className="text-right">{post.metrics?.views}</td>
                    <td className="text-right">{post.metrics?.replies}</td>
                    <td className="text-right">{post.metrics?.signups}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4">아직 유형별 게시물이 1개씩이라 더 지켜봐야 해요. 다음 콘텐츠 5개를 준비해 두었습니다.</p>
            <Link href="/demo/advice" className={button}>성과 분석 보기</Link>
          </>
        ) : (
          <>
            <p className="text-lg font-semibold">콘텐츠 1개를 게시하지 못했습니다</p>
            <p className="mt-3">스레드 응답 오류로 게시하지 못했습니다. 중복 게시를 막기 위해 자동 재시도는 하지 않았어요.</p>
            <p className="mt-3 rounded-lg bg-page/8 p-3">{POSTS.first[2].text.split("\n")[0]}</p>
            <Link href="/demo/results" className={button}>확인 후 다시 게시하기</Link>
          </>
        )}
      </article>
    </main>
  );
}
