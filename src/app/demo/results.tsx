"use client";

import { Check, CircleAlert, CircleHelp } from "lucide-react";
import { useState } from "react";
import { quietButton } from "../styles";
import { ChannelName } from "./channel";
import { dayLabel, POSTS, timeLabel } from "./data";
import { useDemo } from "./store";

type Status = "게시됨" | "실패" | "확인 필요";
const ICONS = {
  게시됨: <Check aria-hidden className="size-4 text-ok" />,
  실패: <CircleAlert aria-hidden className="size-4 text-danger" />,
  "확인 필요": <CircleHelp aria-hidden className="size-4 text-warn" />,
};

/** 게시 결과. 확인하지 못한 글은 다시 보내지 않고 사람에게 묻는다. */
export function Results() {
  const { withChange } = useDemo();
  const posts = POSTS.first.map(withChange);
  const [changed, setChanged] = useState<Record<string, Status>>({ feature: "실패", scene: "확인 필요" });
  const statusOf = (id: string): Status => changed[id] ?? "게시됨";
  const set = (id: string, status: Status) => setChanged({ ...changed, [id]: status });
  const problems = posts.filter((post) => statusOf(post.id) !== "게시됨").length;

  return (
    <>
      <h1 className="px-1 text-xl font-semibold">{problems ? `게시물 ${problems}개의 상태를 확인해 주세요` : "모든 콘텐츠가 게시되었습니다"}</h1>
      <ul className="mt-5 divide-y divide-line border-y border-line">
        {posts.map((post) => {
          const status = statusOf(post.id);
          return (
            <li key={post.id} className="px-1 py-3">
              <div className="flex items-baseline gap-3">
                <span className="shrink-0 font-medium text-ink">{post.approach}</span>
                <span className="min-w-0 truncate text-muted">{post.text.split("\n")[0]}</span>
                <span className="ml-auto flex shrink-0 items-center gap-1.5 self-center">
                  {ICONS[status]}
                  {status}
                </span>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-muted">
                <ChannelName channel={post.channel} />
                {dayLabel(post.date)} {timeLabel(post.time)}
              </p>
              {status === "실패" && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <p className="mr-auto">{post.channel} 응답 오류로 게시하지 못했습니다.</p>
                  <button type="button" onClick={() => set(post.id, "게시됨")} className={quietButton}>
                    게시 재시도
                  </button>
                </div>
              )}
              {status === "확인 필요" && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <p className="mr-auto">SNS에서 게시 여부를 확인해 주세요.</p>
                  <button type="button" onClick={() => set(post.id, "실패")} className={quietButton}>
                    미게시
                  </button>
                  <button type="button" onClick={() => set(post.id, "게시됨")} className={quietButton}>
                    게시 확인
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!problems && <p className="mt-4 px-1">마지막 게시 후 3일이 지나면 성과를 분석합니다.</p>}
    </>
  );
}

export function BrokenAccount() {
  const [fixed, setFixed] = useState(false);
  return (
    <>
      <div role="status">
        <h1 className="px-1 text-xl font-semibold">{fixed ? "계정이 다시 연결되었습니다" : "스레드 계정 연결이 끊겼습니다"}</h1>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-line-strong bg-raised p-4">
        <p className="mr-auto">{fixed ? "내일 오전 8시 30분부터 콘텐츠 2개를 다시 게시합니다." : "예약된 콘텐츠 2개의 게시가 일시 중단되었습니다."}</p>
        {!fixed && (
          <button type="button" onClick={() => setFixed(true)} className={quietButton}>
            다시 연결
          </button>
        )}
      </div>
    </>
  );
}
