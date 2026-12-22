import { expect, test } from "vitest";
import { nextFreeTime, sameSlot, type Slot } from "./slot";

const slot: Slot = { channel: "스레드", date: "2027-01-24", time: "10:00" };

test("채널과 날짜와 시간이 모두 같아야 겹친다", () => {
  expect(sameSlot(slot, { ...slot })).toBe(true);
  expect(sameSlot(slot, { ...slot, channel: "인스타그램" })).toBe(false);
  expect(sameSlot(slot, { ...slot, time: "10:30" })).toBe(false);
});

test("이미 찬 시간은 건너뛰고 비어 있는 시간을 권한다", () => {
  expect(nextFreeTime(slot, [slot])).toBe("10:30");
  expect(nextFreeTime(slot, [slot, { ...slot, time: "10:30" }])).toBe("11:00");
  expect(nextFreeTime({ ...slot, time: "23:40" }, [])).toBeUndefined();
});
