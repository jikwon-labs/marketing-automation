"use client";

import { useState, useTransition } from "react";
import { quietButton } from "@/app/styles";
import type { Suggestion } from "@/lib/quality";
import { proofread } from "./quality-actions";
import { useSpace, muted, row } from "./shared";

type Report = { text: string; error: string; suggestions: Suggestion[] };

export function Proofreader({ text, onApply }: { text: string; onApply: (text: string) => void }) {
  const { brand, version, ai } = useSpace();
  const [pending, start] = useTransition();
  const [report, set] = useState<Report>();
  const current = report?.text === text ? report : undefined;

  function check() {
    start(async () => {
      const result = await proofread(brand.id, version, text).catch(() => ({
        suggestions: [], error: "검수 결과를 받지 못했습니다. 다시 시도해 주세요.",
      }));
      set({ text, ...result });
    });
  }
  function apply(item: Suggestion) {
    if (!current) return;
    const next = text.replace(item.original, () => item.replacement);
    if (next.length > 6000) return;
    const suggestions = current.suggestions.filter((s) =>
      s !== item && !s.disclosure && next.includes(s.original) && next.indexOf(s.original) === next.lastIndexOf(s.original),
    );
    // 첫 줄의 맞춤법을 먼저 고쳐도 표시 제안은 수정된 첫 줄을 기준으로 남긴다.
    const ad = current.suggestions.find((s) => s.disclosure);
    if (ad && !item.disclosure) {
      const original = next.trimStart().split("\n")[0];
      suggestions.unshift({ ...ad, original, replacement: "[광고] " + original });
    }
    set({ ...current, text: next, suggestions });
    onApply(next);
  }

  return (
    <div className="space-y-2 text-sm wrap-anywhere">
      <button type="button" className={quietButton} disabled={!text.trim() || pending} onClick={check}>
        {pending ? "검수 중" : "맞춤법·광고 표시 검수"}
      </button>
      {!ai && <p className={muted}>지금은 광고 표시만 확인합니다. 맞춤법 검사를 쓰려면 AI 설정이 필요합니다.</p>}
      {current && !pending && (
        <>
          {current.error && <p role="alert">{current.error}</p>}
          {!current.error && !current.suggestions.length && <p role="status">남은 제안이 없습니다.</p>}
          {current.suggestions.map((s) => {
            const tooLong = text.length - s.original.length + s.replacement.length > 6000;
            return (
              <div key={s.original + (s.disclosure ? "-ad" : "")} className="space-y-1 border-t border-line pt-2">
                <p>원문 · {s.original}</p>
                <p>제안 · {s.replacement}</p>
                <p className={muted}>이유 · {s.reason}</p>
                <div className={row}>
                  {s.disclosure && (
                    <a className="underline" target="_blank" rel="noreferrer" href="https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=2100000280130">
                      공정위 추천·보증 심사지침 Ⅴ.6
                    </a>
                  )}
                  <button type="button" className={quietButton} disabled={tooLong} onClick={() => apply(s)}>
                    {tooLong ? "본문을 먼저 줄여 주세요" : "이 제안 적용"}
                  </button>
                </div>
              </div>
            );
          })}
          <p className={muted}>검수는 참고용입니다. 광고 표시가 필요한지는 실제 계약과 게시 내용을 함께 확인해 주세요.</p>
        </>
      )}
    </div>
  );
}
