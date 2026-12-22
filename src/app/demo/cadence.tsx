"use client";

import Link from "next/link";
import { planOf, WEEKDAYS, weeklyOf } from "@/lib/cadence";
import { quietButton } from "../styles";
import { ChannelName } from "./channel";
import { Segment } from "./segment";
import { useDemo } from "./store";

const PER_DAY = ["하루 1개", "하루 2개", "하루 3개"] as const;

/** 언제 몇 개를 올릴지 정한다. 이 개수만큼 초안을 만든다. */
export function CadenceSettings() {
  const { demo, set } = useDemo();
  const { cadence } = demo;
  const { total, proven, fresh } = planOf(cadence);
  return (
    <>
      {(["스레드", "인스타그램"] as const).map((channel) => {
        const plan = cadence.channels[channel];
        const change = (next: Partial<typeof plan>) => set({ cadence: { ...cadence, channels: { ...cadence.channels, [channel]: { ...plan, ...next } } } });
        const everyDay = plan.days.length === WEEKDAYS.length;
        return (
          <section key={channel} aria-label={`${channel} 게시 주기`} className="border-b border-line pt-2 pb-5 not-first:pt-5">
            <div className="flex items-center gap-3">
              <h3><ChannelName channel={channel} /></h3>
              <button type="button" onClick={() => change({ days: everyDay ? [] : [...WEEKDAYS] })} className={`${quietButton} ml-auto`}>
                {everyDay ? "모두 해제" : "매일"}
              </button>
              <span className="text-ink">{plan.days.length ? `일주일에 ${weeklyOf(plan)}개` : "만들지 않음"}</span>
            </div>
            <div role="group" aria-label={`${channel} 게시 요일`} className="mt-3 flex flex-wrap gap-1.5">
              {WEEKDAYS.map((day) => {
                const on = plan.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-label={`${day}요일`}
                    aria-pressed={on}
                    onClick={() => change({ days: WEEKDAYS.filter((other) => (other === day ? !on : plan.days.includes(other))) })}
                    className={`${quietButton} min-w-9 justify-center px-2 font-normal aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <div className="mt-3">
              <Segment label={`${channel} 하루 개수`} options={PER_DAY} value={PER_DAY[plan.perDay - 1]} onChange={(name) => change({ perDay: PER_DAY.indexOf(name) + 1 })} />
            </div>
          </section>
        );
      })}
      <label className="mt-5 flex flex-wrap items-center gap-3">
        <span className="font-medium text-ink">초안 만드는 날</span>
        <select
          value={cadence.draftDay}
          onChange={(event) => set({ cadence: { ...cadence, draftDay: WEEKDAYS.find((day) => day === event.target.value) ?? cadence.draftDay } })}
          className="min-h-11 rounded-lg border border-line-strong bg-page px-2.5 text-base text-ink outline-none focus:border-focus sm:min-h-8 sm:text-sm"
        >
          {WEEKDAYS.map((day) => (
            <option key={day} value={day}>매주 {day}요일</option>
          ))}
        </select>
      </label>
      <p role="status" className="mt-4">
        {total
          ? `매주 ${cadence.draftDay}요일에 다음 일주일 치 초안 ${total}개를 만듭니다. 반응이 좋았던 유형 ${proven}개, 새로운 유형 ${fresh}개입니다.`
          : "초안을 자동으로 만들지 않습니다. 소재함이나 직접 작성으로 올릴 수 있어요."}
      </p>
      <p className="mt-1 text-muted">바꾼 내용은 다음에 만드는 초안부터 적용되며, 승인한 초안만 게시됩니다.</p>
    </>
  );
}

/** 초안 검토 위에 다음 초안이 언제 몇 개 나오는지 알려 준다. */
export function NextDrafts() {
  const { demo } = useDemo();
  const { total } = planOf(demo.cadence);
  return (
    <p className="mt-1.5 px-1 text-muted">
      {total ? `다음 초안은 ${demo.cadence.draftDay}요일에 ${total}개 만듭니다.` : "초안을 자동으로 만들지 않습니다."}{" "}
      <Link href="/demo/cadence" className="underline decoration-line-strong underline-offset-4 hover:text-ink">
        게시 주기 변경
      </Link>
    </p>
  );
}
