"use client";

import { ArrowUp, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { inputBox, primaryButton } from "../styles";
import { byApproach, LIBRARY, POSTS, PROFILE_LINK } from "./data";
import { ChannelMark } from "./channel";
import { PostPicker } from "./post-picker";
import { segmentItem } from "./segment";
import { useDemo } from "./store";

const FIRST_THREADS = POSTS.first
  .filter((post) => post.channel === "스레드")
  .sort((a, b) => (b.metrics?.replies ?? 0) - (a.metrics?.replies ?? 0));
const MONTH_THREADS = LIBRARY.filter((post) => post.channel === "스레드" && post.metrics);
const MONTH_RESULTS = byApproach(MONTH_THREADS, (post) => post.metrics?.replies);
const total = (key: "clicks" | "signups") => MONTH_THREADS.reduce((sum, post) => sum + (post.metrics?.[key] ?? 0), PROFILE_LINK[key]);

const cell = "py-2.5 text-right tabular-nums";
const source = "underline decoration-line-strong underline-offset-4 hover:text-ink";

export function Advice() {
  const [showNext, setShowNext] = useState(false);
  return (
    <>
      <h1 className="px-1 text-xl font-semibold">질문형·공감형 콘텐츠의 반응이 좋았어요</h1>
      <table className="mt-5 w-full border-y border-line">
        <caption className="sr-only">스레드 게시 후 3일간의 성과</caption>
        <thead className="text-muted">
          <tr>
            <th scope="col" className="px-1 py-2.5 text-left font-normal">
              <span className="inline-flex items-center gap-1.5">
                <ChannelMark channel="스레드" />
                <span><span className="font-medium text-body">스레드</span> · 게시 3일 후</span>
              </span>
            </th>
            <th scope="col" className={`${cell} font-normal`}>조회수</th>
            <th scope="col" className={`${cell} font-normal`}>답글 수</th>
            <th scope="col" className={`${cell} font-normal`}>클릭</th>
            <th scope="col" className={`${cell} pr-1 font-normal`}>가입</th>
          </tr>
        </thead>
        <tbody>
          {FIRST_THREADS.map((row, index) => (
            <tr key={row.approach} className={`border-t border-line ${index < 2 ? "text-ink" : ""}`}>
              <th scope="row" className="px-1 py-2.5 text-left font-medium">{row.approach}</th>
              <td className={cell}>{row.metrics?.views}</td>
              <td className={cell}>{row.metrics?.replies}</td>
              <td className={cell}>{row.metrics?.clicks}</td>
              <td className={`${cell} pr-1`}>{row.metrics?.signups}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 px-1 text-muted">인스타그램 성과는 별도로 집계합니다. 조회수 236회, 댓글 2개.</p>

      <p className="mt-6 px-1 text-base leading-relaxed">
        질문형과 공감형 콘텐츠는 기능 소개보다 답글이 4배 이상 많았어요. 아직 유형별 게시물이 1개씩이므로 다음 게시물의 반응도 확인해 보세요. 가입은 게시물당 1명 이하라 비교하기엔 일러요.
      </p>

      <h2 id="reference" className="mt-8 scroll-mt-20 px-1 font-medium text-muted">추천 콘텐츠 전략</h2>
      <div className="mt-2 rounded-xl border border-line bg-raised p-4">
        <p className="font-medium text-ink">구체적인 질문을 던지고 자신의 경험을 먼저 공유하기</p>
        <p className="mt-1">한 현장 실험에서 질문형 제목이 일반 제목보다 더 많이 읽혔습니다. 효과는 콘텐츠 주제에 따라 달랐습니다.</p>
        <p className="mt-2 text-muted">
          근거 수준 높음 ·{" "}
          <a href="https://doi.org/10.1080/15534510.2013.847859" target="_blank" rel="noopener noreferrer" className={source}>
            Lai·Farbrot, 2013
          </a>
        </p>
      </div>

      <div className="mt-5 flex justify-end">
        <button type="button" aria-expanded={showNext} aria-controls="next-posts" onClick={() => setShowNext(!showNext)} className={`${primaryButton} gap-1`}>
          추천 콘텐츠 5개 {showNext ? "접기" : "보기"}
          <ChevronDown aria-hidden className={`size-4 ${showNext ? "rotate-180" : ""}`} />
        </button>
      </div>
      <div id="next-posts">{showNext && <PostPicker cards batch="next" />}</div>
      <Ask />
    </>
  );
}

/** 조언 아래에 늘 열려 있는 질문 상자. */
export function Ask({ answered = false }: { answered?: boolean }) {
  const { demo, ask } = useDemo();
  const { question } = demo;
  // 성과 분석 아래에서는 새로 물어본 것만 보여 준다.
  const shown = question && (answered || question.id > 0) ? question : undefined;

  return (
    <section className={answered ? "" : "mt-10"}>
      {answered && <h1 className="px-1 text-xl font-semibold">무엇이 궁금하세요?</h1>}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const text = String(new FormData(form).get("question")).trim();
          if (!text) return;
          ask(text);
          form.reset();
        }}
        className={`${answered ? "mt-5" : ""} flex items-center gap-2 p-1.5 ${inputBox}`}
      >
        <input
          name="question"
          aria-label="마케팅 질문"
          placeholder="마케팅 관련 질문을 입력해 주세요"
          autoComplete="off"
          className="min-h-11 w-full min-w-0 bg-transparent px-2.5 text-base text-ink outline-none sm:min-h-9 sm:text-sm"
        />
        <button type="submit" aria-label="질문 보내기" className={`${primaryButton} px-2.5`}>
          <ArrowUp aria-hidden className="size-4" />
        </button>
      </form>
      {shown && (
        <div role="status" className="mt-7 space-y-3 px-1 text-base leading-relaxed">
          <p className="font-medium text-ink">{shown.text}</p>
          {shown.answered ? (
            <>
          <p>
            링크 클릭 24회에 가입 3명이라면 가입 전환율을 판단하기엔 데이터가 적어요. 우선 답글을 남긴 분들과 대화를 이어가 보세요. 가입을 망설이는 이유나 필요한 기능을 직접 확인할 수 있습니다.
          </p>
          <p>
            Buffer 분석에서는 작성자가 답글에 응답한 게시물의 참여도가 같은 계정의 다른 게시물보다 약 42% 높았습니다. 반응이 좋은 게시물에 답글이 더 많이 달렸을 가능성도 있습니다.
          </p>
          <p className="text-sm text-muted">
            근거 수준 중간 ·{" "}
            <a href="https://buffer.com/resources/threads-comments-engagement/" target="_blank" rel="noopener noreferrer" className={source}>
              Buffer 자체 분석
            </a>
          </p>
            </>
          ) : (
            <p className="text-muted">답변을 준비하고 있어요. 다른 화면으로 이동해도 완료되면 알림으로 알려 드릴게요.</p>
          )}
        </div>
      )}
    </section>
  );
}

export function Direction() {
  const [keep, setKeep] = useState(() => Object.fromEntries(MONTH_RESULTS.map((row) => [row.approach, row.value >= 8])));

  return (
    <>
      <h1 className="px-1 text-xl font-semibold">다음 달 콘텐츠 유형을 선택해 주세요</h1>
      <p className="mt-1.5 px-1">지난 한 달간 링크 클릭 {total("clicks")}회 중 {total("signups")}명이 가입했습니다.</p>
      <ul className="mt-5 divide-y divide-line border-y border-line">
        {MONTH_RESULTS.map((row) => (
          <li key={row.approach} className="flex min-h-16 items-center gap-3 px-1">
            <div>
              <p className={`font-medium ${keep[row.approach] ? "text-ink" : "text-muted"}`}>{row.approach}</p>
              <p className="text-muted tabular-nums">게시물 {row.posts}개 · 답글 중앙값 {row.value}개</p>
            </div>
            <div role="group" aria-label={row.approach} className="ml-auto flex rounded-lg border border-line p-0.5">
              {[true, false].map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  aria-pressed={keep[row.approach] === value}
                  onClick={() => setKeep({ ...keep, [row.approach]: value })}
                  className={segmentItem}
                >
                  {value ? "유지" : "중단"}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 px-1 text-muted">새로운 콘텐츠 유형도 추가해 반응을 비교합니다.</p>
      <div className="mt-5 flex justify-end">
        <Link href="/demo/next" className={primaryButton}>
          다음 콘텐츠 생성
        </Link>
      </div>
    </>
  );
}
