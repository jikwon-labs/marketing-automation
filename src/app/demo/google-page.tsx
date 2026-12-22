"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { primaryButton, quietButton } from "../styles";
import { useDemo } from "./store";

/** GA4 와 서치 콘솔 화면의 공통 틀. 연결하지 않았으면 숫자 대신 연결 안내를 보여 준다. */
export function GooglePage({ source, title, what, children }: { source: "ga4" | "gsc"; title: string; what: string; children: ReactNode }) {
  const { demo } = useDemo();
  const connected = demo.google[source];
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 px-1">
        <div className="mr-auto">
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="flex items-center gap-1.5 text-muted">
            example.com
            <span aria-hidden className={`ml-1 size-2 rounded-full ${connected ? "bg-ok" : "bg-danger"}`} />
            {connected ? "연결됨" : "연결 안 됨"}
          </p>
        </div>
        {connected && (
          <Link href="/demo/tracking" className={quietButton}>
            연결 관리
          </Link>
        )}
      </div>
      {connected ? (
        children
      ) : (
        <div className="mt-6 flex flex-wrap items-center gap-3 border-y border-line px-1 py-5">
          <p className="mr-auto">연결하면 {what} 볼 수 있습니다.</p>
          <Link href="/demo/tracking" className={primaryButton}>
            연결하기
          </Link>
        </div>
      )}
    </>
  );
}

export function Numbers({ items }: { items: readonly (readonly [string, string | number])[] }) {
  return (
    <dl className="mt-5 grid grid-cols-2 gap-x-9 gap-y-4 border-y border-line px-1 py-4 sm:flex">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-muted">{label}</dt>
          <dd className="text-xl font-semibold text-ink tabular-nums">{value.toLocaleString()}</dd>
        </div>
      ))}
    </dl>
  );
}

/** 첫 칸은 이름, 나머지는 숫자인 표. 좁은 화면에서는 minor 칸을 숨긴다. */
export function NumberTable({ title, columns, rows, minor = [] }: { title: string; columns: string[]; rows: (readonly (string | number)[])[]; minor?: number[] }) {
  const hide = (index: number) => (minor.includes(index) ? "max-sm:hidden" : "");
  return (
    <section className="mt-10">
      <h2 className="px-1 font-medium">{title}</h2>
      <table aria-label={title} className="mt-2 w-full border-y border-line tabular-nums">
        <thead className="text-muted">
          <tr>
            {columns.map((name, index) => (
              <th key={name} scope="col" className={`py-2.5 font-normal ${index ? "pl-3 text-right whitespace-nowrap last:pr-1" : "px-1 text-left"} ${hide(index)}`}>{name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...values]) => (
            <tr key={name} className="border-t border-line text-ink">
              <th scope="row" className="px-1 py-3 text-left font-normal">{name}</th>
              {values.map((value, index) => (
                <td key={columns[index + 1]} className={`pl-3 text-right whitespace-nowrap last:pr-1 ${hide(index + 1)}`}>{value.toLocaleString()}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
