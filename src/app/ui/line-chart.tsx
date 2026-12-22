"use client";

import { useState } from "react";
const dayLabel = (date: string) =>
  new Intl.DateTimeFormat("ko-KR", { timeZone: "UTC", month: "long", day: "numeric", weekday: "long" }).format(new Date(date));

/** 눈금을 1, 2, 5 단위로 끊는다. */
export function ticksFor(max: number) {
  const power = 10 ** Math.floor(Math.log10(Math.max(max, 1) / 3));
  const step = Math.max(1, [1, 2, 5, 10].map((n) => n * power).find((n) => n * 4 >= max) ?? max);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
}

const short = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8))}`;

/** 날짜별 수치 한 줄. marks 는 게시물을 올린 날, activeDate 는 다른 목록에서 가리키는 날이다. 마우스나 화살표 키로 하루씩 읽는다. */
export function LineChart({
  name,
  points,
  marks = [],
  activeDate,
}: {
  name: string;
  points: { date: string; value: number }[];
  marks?: string[];
  activeDate?: string;
}) {
  const [pointed, setActive] = useState<number>();
  const linked = points.findIndex((point) => point.date === activeDate);
  const active = pointed ?? (linked < 0 ? undefined : linked);
  const ticks = ticksFor(Math.max(...points.map((point) => point.value)));
  const ceiling = ticks[ticks.length - 1];
  const last = points.length - 1;
  const left = (index: number) => (index / last) * 100;
  const top = (value: number) => 100 - (value / ceiling) * 100;
  const point = active === undefined ? undefined : points[active];
  const total = points.reduce((sum, { value }) => sum + value, 0);

  return (
    <>
      <div className="flex">
        <div aria-hidden className="relative h-44 w-10 shrink-0 text-xs text-muted tabular-nums">
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-2 -translate-y-1/2" style={{ top: `${top(tick)}%` }}>
              {tick.toLocaleString()}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1 pr-2">
          <div
            role="slider"
            tabIndex={0}
            aria-label={`날짜별 ${name}, 최근 ${points.length}일 합계 ${total.toLocaleString()}`}
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={active ?? last}
            aria-valuetext={`${dayLabel(points[active ?? last].date)} ${points[active ?? last].value}`}
            onPointerMove={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              setActive(Math.min(last, Math.max(0, Math.round(((event.clientX - box.left) / box.width) * last))));
            }}
            onPointerLeave={() => setActive(undefined)}
            onFocus={() => setActive((old) => old ?? last)}
            onBlur={() => setActive(undefined)}
            onKeyDown={(event) => {
              const by = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
              if (!by) return;
              event.preventDefault();
              setActive((old = last) => Math.min(last, Math.max(0, old + by)));
            }}
            className="relative h-44"
          >
            {ticks.map((tick) => (
              <span key={tick} aria-hidden className="absolute inset-x-0 border-t border-line" style={{ top: `${top(tick)}%` }} />
            ))}
            <svg
              aria-hidden
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
            >
              <polyline
                points={points.map(({ value }, index) => `${left(index)},${top(value)}`).join(" ")}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="stroke-chart"
              />
            </svg>
            {points.map(({ date, value }, index) =>
              marks.includes(date) ? (
                <span
                  key={date}
                  aria-hidden
                  className="absolute size-2 -translate-1/2 rounded-full border-2 border-page bg-chart"
                  style={{ left: `${left(index)}%`, top: `${top(value)}%` }}
                />
              ) : null,
            )}
            {point && active !== undefined && (
              <>
                <span
                  aria-hidden
                  className="absolute inset-y-0 border-l border-line-strong"
                  style={{ left: `${left(active)}%` }}
                />
                <span
                  aria-hidden
                  className="absolute size-2.5 -translate-1/2 rounded-full border-2 border-page bg-chart-active"
                  style={{ left: `${left(active)}%`, top: `${top(point.value)}%` }}
                />
                <div
                  className={`pointer-events-none absolute top-0 z-10 rounded-lg border border-line-strong bg-raised px-2.5 py-2 whitespace-nowrap shadow-box ${active > last / 2 ? "-translate-x-[calc(100%+0.5rem)]" : "translate-x-2"}`}
                  style={{ left: `${left(active)}%` }}
                >
                  <p className="font-semibold text-ink">
                    {name} {point.value.toLocaleString()}
                  </p>
                  <p className="text-muted">
                    {dayLabel(point.date)}
                    {marks.includes(point.date) ? ", 게시한 날" : ""}
                  </p>
                </div>
              </>
            )}
          </div>
          <div aria-hidden className="mt-1.5 flex justify-between text-xs text-muted tabular-nums">
            {[0, Math.round(last / 2), last].map((index) => (
              <span key={index}>{short(points[index].date)}</span>
            ))}
          </div>
        </div>
      </div>
      {marks.length > 0 && (
        <p className="mt-3 flex items-center gap-1.5 px-1 text-muted">
          <span aria-hidden className="size-2 rounded-full bg-chart" />
          게시물을 올린 날
        </p>
      )}
      <details className="mt-3">
        <summary className="inline-block cursor-pointer px-1 text-muted underline decoration-line-strong underline-offset-4 hover:text-ink">
          표로 보기
        </summary>
        <table className="mt-2 w-full border-y border-line tabular-nums">
          <tbody>
            {[...points].reverse().map(({ date, value }) => (
              <tr
                key={date}
                data-active={date === point?.date || undefined}
                className="transition-colors not-first:border-t not-first:border-line data-active:bg-hover"
              >
                <th scope="row" className="px-1 py-1.5 text-left font-normal">
                  {dayLabel(date)}
                </th>
                <td className="px-1 text-right text-ink">{value.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
