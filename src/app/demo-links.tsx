"use client";

import { ChevronDown, ChevronLeft, ChevronRight, PanelBottomOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { DEMO_GROUPS, DEMO_STEPS } from "@/lib/demo";

const KEY = "demo-links";
const listeners = new Set<() => void>();
const isWide = () => window.matchMedia("(min-width: 768px)").matches;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** 고른 적이 없으면 PC 에서는 열고 휴대폰에서는 닫아 둔다. */
function isOpen() {
  const saved = localStorage.getItem(KEY);
  return saved ? saved === "open" : isWide();
}

function setOpen(open: boolean) {
  localStorage.setItem(KEY, open ? "open" : "closed");
  listeners.forEach((listener) => listener());
}

/** 목업 화면을 바로 여는 상자. 화면을 밀지 않고 위에 얹으며, 위쪽 줄의 알림 종은 가리지 않는다. */
export function DemoLinks() {
  const pathname = usePathname();
  const open = useSyncExternalStore(subscribe, isOpen, () => false);
  const index = DEMO_STEPS.findIndex(([step]) => pathname === `/demo/${step}`);
  const move = "inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-lg hover:bg-hover hover:text-ink md:min-h-8";

  if (!open) {
    return (
      <button
        type="button"
        aria-expanded={false}
        onClick={() => setOpen(true)}
        className="fixed right-4 bottom-4 z-30 inline-flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-raised px-3 font-medium text-ink shadow-box hover:bg-hover md:min-h-9"
      >
        <PanelBottomOpen aria-hidden className="size-4 text-muted" />
        바로가기
      </button>
    );
  }

  const previous = DEMO_STEPS[index - 1];
  const next = DEMO_STEPS[index + 1];
  return (
    <nav
      aria-label="데모 바로가기"
      className="fixed right-4 bottom-4 z-30 flex max-h-[calc(100dvh-5rem)] w-52 flex-col rounded-xl border border-line-strong bg-raised shadow-box"
    >
      <button
        type="button"
        aria-expanded
        onClick={() => setOpen(false)}
        className="flex min-h-11 shrink-0 items-center justify-between rounded-t-xl px-3.5 font-medium text-ink hover:bg-hover md:min-h-10"
      >
        바로가기
        <span className="inline-flex items-center gap-1 text-muted">
          닫기
          <ChevronDown aria-hidden className="size-4" />
        </span>
      </button>
      <div className="min-h-0 overflow-y-auto border-y border-line p-1.5">
        {DEMO_GROUPS.map((group) => (
          <div key={group.name} className="not-first:mt-2">
            <p className="px-2 py-0.5 text-xs text-muted">{group.name}</p>
            <ul>
              {group.steps.map(([step, label]) => (
                <li key={step}>
                  <Link
                    href={`/demo/${step}`}
                    aria-current={pathname === `/demo/${step}` ? "page" : undefined}
                    onClick={() => !isWide() && setOpen(false)}
                    className="flex min-h-10 items-center rounded-md px-2 hover:bg-hover hover:text-ink aria-[current=page]:bg-accent/25 aria-[current=page]:text-ink md:min-h-7"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {/* 목업을 나가 로그인한 실제 화면으로 간다. */}
        <Link href="/" className="mt-2 flex min-h-10 items-center rounded-md border-t border-line px-2 text-muted hover:bg-hover hover:text-ink md:min-h-8">
          내 프로젝트로 이동
        </Link>
      </div>
      <div className="flex shrink-0 p-1.5">
        {previous && (
          <Link href={`/demo/${previous[0]}`} className={move}>
            <ChevronLeft aria-hidden className="size-4" />
            이전
          </Link>
        )}
        {next && (
          <Link href={`/demo/${next[0]}`} className={move}>
            {index < 0 ? "처음부터 보기" : "다음"}
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        )}
      </div>
    </nav>
  );
}
