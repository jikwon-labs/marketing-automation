"use client";

import { CalendarClock } from "lucide-react";
import { nextFreeTime, sameSlot, type Slot } from "@/lib/slot";
import { quietButton } from "../styles";
import { timeLabel } from "./data";
import { useDemo, type DemoPost } from "./store";

/** 같은 채널, 같은 시간에 이미 예약된 다른 콘텐츠. */
export function useClash(slot: Slot, exceptId?: string) {
  const { posts } = useDemo();
  const others = posts.filter((post) => post.id !== exceptId);
  return { clash: others.find((post) => sameSlot(post, slot)), freeTime: nextFreeTime(slot, others) };
}

/** 시간이 겹친다고 알린다. 예약을 막지는 않는다. */
export function ClashNotice({ clash, freeTime, saved, onOpen, onMove }: { clash: DemoPost; freeTime?: string; saved?: boolean; onOpen?: () => void; onMove: (time: string) => void }) {
  const { nameOf } = useDemo();
  return (
    <div role="status" className="mt-4 flex gap-3 rounded-lg border border-line-strong p-3">
      <CalendarClock aria-hidden className="mt-0.5 size-4 shrink-0 text-warn" />
      <div className="min-w-0">
        <p className="font-medium text-ink">{clash.by ? `${nameOf(clash.by)}님이 같은 시간에 콘텐츠를 예약했어요` : "같은 시간에 예약된 콘텐츠가 있어요"}</p>
        <p className="mt-0.5 truncate text-muted">{clash.text.split("\n")[0]}</p>
        {saved && <p className="mt-0.5 text-muted">작성 중이던 글은 임시저장했습니다.</p>}
        <div className="mt-2.5 flex flex-wrap gap-2">
          {freeTime && (
            <button type="button" onClick={() => onMove(freeTime)} className={quietButton}>
              {timeLabel(freeTime)}으로 변경
            </button>
          )}
          {onOpen && (
            <button type="button" onClick={onOpen} className={quietButton}>
              예약된 콘텐츠 보기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
