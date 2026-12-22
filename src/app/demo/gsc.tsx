"use client";

import { Check, LoaderCircle, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { quietButton } from "../styles";
import { addDays, SEARCH_CLICKS, SEARCH_PAGES, SEARCH_SHOWN, SEARCH_WORDS, SEARCHES, TODAY } from "./data";
import { GooglePage, Numbers, NumberTable } from "./google-page";
import { LineChart } from "./line-chart";
import { Segment } from "./segment";
import { useDemo } from "./store";

const add = (values: number[]) => values.reduce((sum, value) => sum + value, 0);
const rate = (clicks: number, shown: number) => `${((clicks / shown) * 100).toFixed(1)}%`;
/** 검색 데이터는 2~3일 늦게 나온다. */
const LATE = 2;

/** 사람들이 구글에서 무엇을 찾다가 들어오는지 보고 콘텐츠로 잇는다. */
export function GscPage() {
  return (
    <GooglePage source="gsc" title="Search Console" what="사람들이 검색하는 말과 추천 콘텐츠를">
      <Performance />
    </GooglePage>
  );
}

function Performance() {
  const [metric, setMetric] = useState<"클릭" | "노출">("클릭");
  const values = metric === "클릭" ? SEARCH_CLICKS : SEARCH_SHOWN;
  const points = values.map((value, index) => ({ date: addDays(TODAY, index - values.length - LATE + 1), value }));
  const clicks = add(SEARCH_CLICKS);
  const shown = add(SEARCH_SHOWN);
  return (
    <>
      <Numbers items={[["클릭", clicks], ["노출", shown], ["클릭률", rate(clicks, shown)], ["평균 순위", "11.4위"]]} />
      <NumberTable
        title="검색어"
        columns={["검색어", "클릭", "노출", "클릭률", "평균 순위"]}
        minor={[3]}
        rows={SEARCH_WORDS.map(([word, clicked, seen, position]) => [word, clicked, seen, rate(clicked, seen), `${position}위`])}
      />
      <Searches />
      <div className="mt-10 mb-5 flex flex-wrap items-center gap-3 px-1">
        <h2 className="mr-auto font-medium">날짜별 {metric}</h2>
        <Segment label="지표" options={["클릭", "노출"]} value={metric} onChange={setMetric} />
      </div>
      <LineChart key={metric} name={metric} points={points} />
      <NumberTable title="검색 결과에 나온 페이지" columns={["페이지", "클릭", "노출", "클릭률"]} minor={[3]} rows={SEARCH_PAGES.map(([page, clicked, seen]) => [page, clicked, seen, rate(clicked, seen)])} />
      <p className="mt-3 px-1 text-muted">최근 28일 기준이며 검색 데이터는 2~3일 늦게 반영됩니다. 클릭률은 클릭 ÷ 노출입니다.</p>
    </>
  );
}

function Searches() {
  const { demo, makeSearchDraft } = useDemo();
  return (
    <>
      <h2 className="mt-10 px-1 font-medium">검색어로 추천하는 콘텐츠</h2>
      <ul aria-label="검색어 추천" className="mt-2 divide-y divide-line border-y border-line">
        {SEARCHES.map((search) => {
          const state = demo.searchDrafts[search.id];
          return (
            <li key={search.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-1 py-4">
              <div className="min-w-0 flex-1 basis-72">
                <p className="text-base font-medium text-ink">{search.query}</p>
                <p className="mt-0.5">{search.idea}</p>
                <p className="mt-1 text-muted tabular-nums">
                  검색 노출 {search.before} → {search.shown}회 · 클릭 {search.clicks}회
                </p>
              </div>
              <div role="status" className="flex min-h-9 items-center gap-2">
                {state === "making" ? (
                  <>
                    <LoaderCircle aria-hidden className="size-4 text-muted motion-safe:animate-spin" />
                    초안을 만들고 있어요
                  </>
                ) : state === "done" ? (
                  <>
                    <Check aria-hidden className="size-4 text-ok" />
                    초안이 준비됐어요
                    <Link href="/demo/drafts" className={quietButton}>
                      초안 보기
                    </Link>
                  </>
                ) : (
                  <button type="button" aria-label={`${search.query} 초안 만들기`} onClick={() => makeSearchDraft(search.id)} className={`${quietButton} gap-1.5`}>
                    <Sparkles aria-hidden className="size-4" />
                    초안 만들기
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 px-1 text-muted">Google 검색 결과에 내 사이트가 나온 횟수를 이전 28일과 비교했습니다.</p>
    </>
  );
}
