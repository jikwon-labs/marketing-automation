import type { ReactNode } from "react";

/** 얇은 위쪽 줄과 가운데 칸. 휴대폰에서는 프로젝트 메뉴가 위쪽 줄을 대신한다. */
export function PageFrame({ bar, wide, children }: { bar: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <>
      <div className="sticky top-0 z-20 hidden h-14 items-center gap-2 border-b border-line bg-page px-5 font-semibold text-ink md:flex">{bar}</div>
      <div className={`mx-auto w-full px-4 pb-20 ${wide ? "max-w-[62rem] pt-8" : "max-w-[37rem] pt-10 md:pt-16"}`}>{children}</div>
    </>
  );
}
