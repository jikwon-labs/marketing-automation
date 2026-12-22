"use client";
import Link from "next/link";
import { planOf } from "@/lib/cadence";
import { CadenceFields } from "../ui/cadence";
import { useDemo } from "./store";
export function CadenceSettings() {
  const { demo, set } = useDemo();
  return <CadenceFields cadence={demo.cadence} set={set} />;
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
