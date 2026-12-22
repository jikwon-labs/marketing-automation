"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { ChannelName } from "./channel";
import { dayLabel, TODAY, type Post } from "./data";
import { PostDialog } from "./post-dialog";
import { PostsHeader } from "./posts-header";
import { useDemo } from "./store";

const COLUMNS = [
  ["by", "올린 사람"],
  ["date", "게시일"],
  ["views", "조회수"],
  ["replies", "답글"],
  ["clicks", "클릭"],
  ["signups", "가입"],
] as const;
type SortKey = (typeof COLUMNS)[number][0];

const valueOf = (post: Post, key: SortKey) => (key === "by" ? (post.by ?? "") : key === "date" ? Date.parse(`${post.date}T${post.time}`) : post.metrics?.[key]);

/** 수치가 없는 게시물은 어느 방향으로 정렬해도 맨 아래에 둔다. */
function compare(a: Post, b: Post, key: SortKey, ascending: boolean) {
  const [x, y] = [valueOf(a, key), valueOf(b, key)];
  if (x === undefined || y === undefined) return Number(x === undefined) - Number(y === undefined);
  return (x < y ? -1 : x > y ? 1 : 0) * (ascending ? 1 : -1);
}

const number = "w-20 py-3 text-right align-top tabular-nums max-lg:hidden";

export function PastPosts() {
  const { nameOf, posts: all } = useDemo();
  const [sort, setSort] = useState<{ key: SortKey; ascending: boolean }>({ key: "date", ascending: false });
  const [openId, setOpenId] = useState<string>();
  const posts = all.filter((post) => post.date <= TODAY).reverse().sort((a, b) => compare(a, b, sort.key, sort.ascending));
  const Arrow = sort.ascending ? ArrowUp : ArrowDown;
  const open = posts.find((post) => post.id === openId);

  return (
    <>
      <PostsHeader title={`게시한 콘텐츠 ${posts.length}개`} />
      <table className="mt-5 w-full border-y border-line">
        {/* 휴대폰에서는 열이 없으므로 제목 줄만 한 줄로 펼쳐 정렬 버튼으로 쓴다. */}
        <thead className="text-muted max-lg:block">
          <tr className="max-lg:flex max-lg:justify-between">
            <th scope="col" className="px-1 text-left font-normal max-lg:hidden">게시물</th>
            {COLUMNS.map(([key, name]) => {
              const active = key === sort.key;
              return (
                <th key={key} scope="col" aria-sort={active ? (sort.ascending ? "ascending" : "descending") : undefined} className={`font-normal lg:last:pr-1 ${key === "by" ? "pl-4 text-left max-md:hidden" : "text-right"}`}>
                  <button
                    type="button"
                    onClick={() => setSort({ key, ascending: active && !sort.ascending })}
                    className={`group inline-flex min-h-11 items-center gap-0.5 whitespace-nowrap hover:text-ink lg:min-h-10 ${active ? "font-medium text-ink" : ""}`}
                  >
                    {key === "by" && name}
                    {active ? <Arrow aria-hidden className="size-3.5" /> : <ArrowDown aria-hidden className="size-3.5 opacity-0 group-hover:opacity-60" />}
                    {key !== "by" && name}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {posts.map(({ id, by, approach, channel, date, text, metrics }) => (
            <tr key={id} className="relative border-t border-line hover:bg-hover">
              <td className="px-1 py-3">
                <button type="button" onClick={() => setOpenId(id)} className="line-clamp-2 text-left text-ink after:absolute after:inset-0">
                  {text.replace(/\n+/g, " ")}
                </button>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-muted">
                  <ChannelName channel={channel} />
                  <span>{approach}</span>
                  <span className="lg:hidden">{dayLabel(date)}</span>
                  <span className="lg:hidden">올린 사람 {nameOf(by)}</span>
                </p>
                <p className="mt-0.5 text-muted lg:hidden">
                  {metrics
                    ? `조회수 ${metrics.views}, ${channel === "인스타그램" ? "댓글" : "답글"} ${metrics.replies}${metrics.clicks === undefined ? "" : `, 클릭 ${metrics.clicks}, 가입 ${metrics.signups}`}`
                    : "집계 중"}
                </p>
              </td>
              <td className="w-32 max-w-32 truncate py-3 pl-4 align-top max-lg:hidden">{nameOf(by)}</td>
              <td className="w-36 py-3 text-right align-top whitespace-nowrap text-muted max-lg:hidden">{dayLabel(date)}</td>
              {metrics ? (
                <>
                  <td className={number}>{metrics.views}</td>
                  <td className={number}>{metrics.replies}</td>
                  <td className={number}>{metrics.clicks ?? "-"}</td>
                  <td className={`${number} pr-1`}>{metrics.signups ?? "-"}</td>
                </>
              ) : (
                <td colSpan={4} className="py-3 pr-1 text-right align-top text-muted max-lg:hidden">집계 중</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 px-1 text-muted">모든 수치는 게시 후 3일 기준입니다. 인스타그램은 답글 대신 댓글 수를 표시하며, 클릭과 가입은 프로필 링크로 따로 집계합니다.</p>
      {open && <PostDialog key={open.id} post={open} today={TODAY} onClose={() => setOpenId(undefined)} />}
    </>
  );
}
