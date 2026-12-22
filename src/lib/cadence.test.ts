import { expect, test } from "vitest";
import { DEFAULT_CADENCE, planOf, WEEKDAYS } from "./cadence";

test("기본값은 일주일에 5개이고 3개와 2개로 나눈다", () => {
  expect(planOf(DEFAULT_CADENCE)).toEqual({ total: 5, proven: 3, fresh: 2 });
});

test("채널마다 요일 수와 하루 개수를 곱해 더한다", () => {
  const channels = { 스레드: { days: [...WEEKDAYS], perDay: 2 }, 인스타그램: { days: [], perDay: 1 } };
  expect(planOf({ draftDay: "일", channels })).toEqual({ total: 14, proven: 10, fresh: 4 });
});
