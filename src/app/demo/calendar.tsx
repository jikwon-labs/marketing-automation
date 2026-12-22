"use client";
import { useState } from "react";
import { quietButton } from "../styles";
import { CalendarBoard } from "../ui/calendar";
import { POSTS, TODAY } from "./data";
import { PostDialog } from "./post-dialog";
import { PostsHeader } from "./posts-header";
import { useDemo } from "./store";
export { CalendarBoard };
/** 올린 글과 올릴 글을 하나도 접지 않고 보여 준다. */
export function Calendar({ justScheduled = false }: { justScheduled?: boolean }) {
  const { demo, drafts, posts: all, changePost } = useDemo();
  let posts = all;
  let today = TODAY;
  if (justScheduled) {
    const approved = drafts(demo.batch).filter((post) => demo.changes[post.id]?.status === "approved");
    const ids = new Set((approved.length ? approved : POSTS[demo.batch]).map((post) => post.id));
    if (demo.batch === "next") POSTS.first.forEach((post) => ids.add(post.id));
    posts = all.filter((post) => ids.has(post.id));
    today = demo.batch === "first" ? "2026-12-22" : "2026-12-30";
  }

  const [month, setMonth] = useState(justScheduled && demo.batch === "first" ? "2026-12" : "2027-01");
  const [openId, setOpenId] = useState<string>();
  const open = posts.find((post) => post.id === openId);
  const canceled = !justScheduled && Object.entries(demo.changes).find(([, change]) => change.status === "canceled")?.[0];
  const waiting = posts.filter((post) => post.date > today).length;

  return (
    <>
      <PostsHeader title={justScheduled ? `콘텐츠 ${waiting}개를 예약했습니다` : `예약된 콘텐츠 ${waiting}개`} />
      <div className="mt-5">
        <CalendarBoard posts={posts} today={today} month={month} onMonth={setMonth} onOpen={setOpenId} />
      </div>
      {canceled && (
        <p role="status" className="mt-4 flex items-center gap-3 px-1">
          예약이 취소되었습니다.
          <button type="button" onClick={() => changePost(canceled, { status: undefined })} className={quietButton}>
            실행 취소
          </button>
        </p>
      )}
      {open && <PostDialog key={open.id} post={open} today={today} onClose={() => setOpenId(undefined)} />}
    </>
  );
}
