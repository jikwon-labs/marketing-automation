import type { Channel } from "./post-check";

export type Slot = { channel: Channel; date: string; time: string };

/** 채널, 날짜, 시간이 모두 같으면 겹친 것으로 본다. 채널이 다르면 같은 시간에 올려도 된다. */
export const sameSlot = (a: Slot, b: Slot) => a.channel === b.channel && a.date === b.date && a.time === b.time;

/** 같은 날 30분씩 뒤로 가며 비어 있는 시간을 찾는다. 자정을 넘기면 권하지 않는다. */
export function nextFreeTime(slot: Slot, taken: Slot[]) {
  const [hour, minute] = slot.time.split(":").map(Number);
  for (let at = hour * 60 + minute + 30; at < 24 * 60; at += 30) {
    const time = `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`;
    if (!taken.some((other) => sameSlot({ ...slot, time }, other))) return time;
  }
  return undefined;
}
