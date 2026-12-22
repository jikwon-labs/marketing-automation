"use client";

import { Bell, BookOpen, CalendarClock, Compass, Globe, MessageCircle, Search, Sparkles, TrendingUp, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useStableRows } from "../ui/stable-rows";
import { quietButton } from "../styles";
import { dayLabel, LIBRARY, SEARCHES, timeLabel, TODAY, visitsAround } from "./data";
import { useDemo } from "./store";

type Notice = { id: string; icon: LucideIcon; title: string; body: string; when: string; href: string; pending?: boolean };

const firstLine = (id: string) => LIBRARY.find((post) => post.id === id)?.text.split("\n")[0] ?? "";

/** 같은 유형의 바로 앞 게시물과 견준다. 비율 대신 원래 숫자를 보여 준다. */
function growth(): Notice | undefined {
  const measured = LIBRARY.filter((post) => post.channel === "스레드" && post.date <= TODAY && post.metrics);
  const latest = measured[measured.length - 1];
  const previous = measured.findLast((post) => post.approach === latest.approach && post.id !== latest.id);
  const now = latest.metrics?.replies ?? 0;
  const before = previous?.metrics?.replies ?? 0;
  if (now <= before) return undefined;
  return {
    id: "growth",
    icon: TrendingUp,
    title: `지난 ${latest.approach} 게시물보다 답글이 ${now - before}개 늘었어요`,
    body: `답글 ${before}개 → ${now}개 · ${firstLine(latest.id)}`,
    when: "오늘 오전 8:30",
    href: "/demo/stats",
  };
}

/** 게시한 날 웹사이트 방문이 전날보다 늘었을 때만 알린다. */
function visits(): Notice | undefined {
  const latest = LIBRARY.filter((post) => post.date <= TODAY && post.metrics).at(-1);
  if (!latest) return undefined;
  const { before, after } = visitsAround(latest.date);
  if (after <= before) return undefined;
  return {
    id: "visits",
    icon: Globe,
    title: `게시한 날 웹사이트 방문이 ${after - before}회 늘었어요`,
    body: `방문 ${before}회 → ${after}회 · ${firstLine(latest.id)}`,
    when: "오늘 오전 8:40",
    href: "/demo/ga4",
  };
}

const NOTICES: Notice[] = [
  {
    id: "replies",
    icon: MessageCircle,
    title: "게시 후 24시간 동안 답글이 9개 달렸어요",
    body: `1시간 2개 · 3시간 4개 · 5시간 5개 · 24시간 9개 · ${firstLine("l7")}`,
    when: "오늘 오후 12:10",
    href: "/demo/past",
  },
  {
    id: "next",
    icon: Compass,
    title: "후속 콘텐츠 5개를 추천해 드려요",
    body: "반응이 좋았던 질문형·공감형 3개와 새로운 유형 2개입니다.",
    when: "오늘 오전 9:00",
    href: "/demo/next",
  },
  visits(),
  growth(),
  {
    id: "search",
    icon: Search,
    title: `"${SEARCHES[0].query}" 검색이 늘었어요`,
    body: "이 검색어를 바탕으로 글을 추천했어요.",
    when: "어제",
    href: "/demo/gsc",
  },
  {
    id: "reference",
    icon: BookOpen,
    title: "새 참고 자료가 있어요",
    body: "질문형 제목의 효과를 실험한 연구입니다.",
    when: "어제",
    href: "/demo/advice#reference",
  },
  {
    id: "direction",
    icon: Compass,
    title: "다음 달 콘텐츠 방향을 정할 때예요",
    body: "질문형과 공감형은 유지하고, 기능 소개는 줄여 보세요.",
    when: "어제",
    href: "/demo/direction",
  },
].filter((notice) => notice !== undefined);

export function NotificationBell({ defaultOpen, id }: { defaultOpen?: boolean; id: string }) {
  const { demo, nameOf, posts, set } = useDemo();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const { question, readIds } = demo;
  const clash = posts.find((post) => post.id === demo.clashId);
  const clashNotice: Notice[] = clash
    ? [
        {
          id: "clash",
          icon: CalendarClock,
          title: `${nameOf(clash.by)}님이 같은 시간에 콘텐츠를 예약했어요`,
          body: `${dayLabel(clash.date)} ${timeLabel(clash.time)}${demo.writing?.text.trim() ? " · 작성 중이던 글은 임시저장했습니다." : ""}`,
          when: "방금 전",
          href: demo.writing?.text.trim() ? "/demo/write" : "/demo/calendar",
        },
      ]
    : [];
  const answered: Notice[] = question
    ? [
        {
          id: `answer-${question.id}`,
          icon: Sparkles,
          title: question.answered ? "답변을 확인해 보세요" : "AI가 답변을 준비하고 있어요",
          body: question.answered ? question.text : "완료되면 알려 드릴게요.",
          when: question.answered ? (question.id === 0 ? "오늘 오후 1:20" : "방금 전") : "",
          pending: !question.answered,
          href: "/demo/ask",
        },
        ...NOTICES,
      ]
    : NOTICES;
  // 연결을 끊은 데이터의 소식은 보여 주지 않는다.
  const hidden = [!demo.google.ga4 && "visits", !demo.google.gsc && "search"];
  const notices = [...clashNotice, ...answered].filter((notice) => !hidden.includes(notice.id));
  const ordered = useStableRows(notices);
  const unread = notices.filter((notice) => !notice.pending && !readIds.includes(notice.id)).length;
  const read = (ids: string[]) => set({ readIds: [...new Set([...readIds, ...ids])] });

  // PC 와 휴대폰 자리에 하나씩 있으므로 지금 보이는 쪽만 연다.
  useEffect(() => {
    if (defaultOpen && buttonRef.current?.getClientRects().length) popoverRef.current?.showPopover();
  }, [defaultOpen]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={id}
        onClick={ordered.reset}
        aria-label={unread ? `알림, 읽지 않음 ${unread}개` : "알림"}
        className="relative ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-hover hover:text-ink md:size-9"
      >
        <Bell aria-hidden className="size-4.5" />
        {unread > 0 && (
          <span aria-hidden className="absolute top-0.5 right-0 min-w-4 rounded-full bg-danger px-1 text-center text-[0.625rem] leading-4 font-semibold text-page tabular-nums">
            {unread}
          </span>
        )}
      </button>
      <div
        ref={popoverRef}
        id={id}
        popover="auto"
        role="dialog"
        aria-label="알림 목록"
        data-scroll-lock
        className="inset-auto top-14 right-3 max-h-[calc(100dvh-5rem)] w-96 max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-xl border border-line-strong bg-raised p-0 font-normal text-body shadow-box"
      >
        <div className="flex min-h-13 items-center gap-3 border-b border-line pr-2 pl-4">
          <h2 className="mr-auto font-semibold">알림</h2>
          <button type="button" className={`${quietButton} border-transparent text-muted disabled:opacity-50`} disabled={!ordered.reordered} onClick={ordered.reset}>최신순</button>
          {unread > 0 && (
            <button type="button" onClick={() => read(notices.filter((notice) => !notice.pending).map((notice) => notice.id))} className={`${quietButton} border-transparent text-muted`}>
              모두 읽음
            </button>
          )}
        </div>
        <ul className="divide-y divide-line">
          {ordered.rows.map(({ id: noticeId, icon: Icon, title, body, when, href, pending }) => {
            const isRead = readIds.includes(noticeId);
            const answer = noticeId.startsWith("answer-");
            const row = "flex gap-3 px-4 py-3";
            const content = (
              <>
                <Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${isRead || pending ? "text-muted" : "text-focus"}`} />
                <span className="min-w-0 flex-1">
                  <span className={`block ${answer ? "min-h-[2lh]" : ""} ${isRead || pending ? "" : "font-medium text-ink"}`}>{title}</span>
                  <span className={`mt-0.5 line-clamp-2 text-muted ${answer ? "min-h-[2lh]" : ""}`}>{body}</span>
                  <span className="mt-1 block min-h-[1lh] text-xs text-muted">{when}</span>
                </span>
                <span aria-hidden={isRead || Boolean(pending)} className={`mt-1.5 size-2 shrink-0 rounded-full bg-focus ${isRead || pending ? "invisible" : ""}`}>
                  <span className="sr-only">읽지 않음</span>
                </span>
              </>
            );
            return (
              <li key={noticeId}>
                {pending ? (
                  <div role="status" className={row}>{content}</div>
                ) : (
                  <Link
                    href={href}
                    onClick={() => {
                      read([noticeId]);
                      popoverRef.current?.hidePopover();
                    }}
                    className={`${row} transition-colors hover:bg-hover`}
                  >
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
