import type { Channel } from "./post-check";

export const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;
export type Weekday = (typeof WEEKDAYS)[number];
/** 채널마다 올릴 요일과 하루 개수. draftDay 에 다음 일주일 치 초안을 만든다. */
export type Cadence = { draftDay: Weekday; channels: Record<Channel, { days: Weekday[]; perDay: number }> };

/** 조사한 권장 범위(주 3~5회)에 맞춘 시작값이다. 근거는 docs/product/experiment-loop.md 에 있다. */
export const DEFAULT_CADENCE: Cadence = {
  draftDay: "일",
  channels: { 스레드: { days: ["월", "수", "금"], perDay: 1 }, 인스타그램: { days: ["화", "토"], perDay: 1 } },
};

export const weeklyOf = ({ days, perDay }: { days: Weekday[]; perDay: number }) => days.length * perDay;

/** 일주일 치 개수와, 그중 반응이 좋았던 유형(약 70%)과 새 유형(약 30%)의 개수. */
export function planOf({ channels }: Cadence) {
  const total = weeklyOf(channels.스레드) + weeklyOf(channels.인스타그램);
  const fresh = Math.round(total * 0.3);
  return { total, proven: total - fresh, fresh };
}
