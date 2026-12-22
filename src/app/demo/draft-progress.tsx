import { Check, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { quietButton } from "../styles";

/** 완료 링크와 상태 문구가 차지할 자리를 작업 중에도 유지한다. */
export function DraftProgress({ done, makingLabel = "초안을 만들고 있어요", className = "" }: { done: boolean; makingLabel?: string; className?: string }) {
  return (
    <div role="status" className={`flex min-w-0 items-center gap-2 ${className}`}>
      {done ? (
        <Check aria-hidden className="size-4 shrink-0 text-ok" />
      ) : (
        <LoaderCircle aria-hidden className="size-4 shrink-0 text-muted motion-safe:animate-spin" />
      )}
      <span className="grid min-w-0">
        <span aria-hidden={done} className={`col-start-1 row-start-1 ${done ? "invisible" : ""}`}>{makingLabel}</span>
        <span aria-hidden={!done} className={`col-start-1 row-start-1 ${done ? "" : "invisible"}`}>초안이 준비됐어요</span>
      </span>
      {done ? (
        <Link href="/demo/drafts" className={`${quietButton} ml-auto`}>초안 보기</Link>
      ) : (
        <span aria-hidden className={`${quietButton} invisible ml-auto`}>초안 보기</span>
      )}
    </div>
  );
}
