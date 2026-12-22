"use client";

import { useState, useTransition } from "react";
import { quietButton } from "@/app/styles";
import { useSpace, Form, field, muted, panel } from "./shared";
import { strategies } from "./quality-actions";

export function StrategyDrafts() {
  const { brand: b, version, ai } = useSpace();
  const [generating, start] = useTransition();
  const [result, setResult] = useState<Awaited<ReturnType<typeof strategies>> & { version: number }>();
  function generate() {
    start(async () => {
      const response = await strategies(b.id, version).catch(() => ({
        plans: [], error: "전략 초안을 받지 못했습니다. 다시 시도해 주세요.",
      }));
      setResult({ ...response, version });
    });
  }
  return (
    <>
      {ai ? (
        <div className="space-y-2">
          <button type="button" className={quietButton} disabled={generating} onClick={generate}>
            {generating ? "전략을 만들고 있습니다" : "AI 전략 초안 3개 만들기"}
          </button>
          <p className={muted}>서비스 설명과 채널별 성과를 참고합니다. 하나를 고른 뒤 직접 수정해 설정하세요.</p>
          {result?.error && <p role="alert">{result.error}</p>}
          {!!result?.plans.length && result.version !== version && (
            <p className={muted}>초안을 만든 뒤 프로젝트가 바뀌었습니다. 최신 성과와 내용을 비교해 주세요.</p>
          )}
        </div>
      ) : <p className={muted}>AI 설정이 없어 기본 문구를 보여 드립니다. 내용을 고쳐서 사용하세요.</p>}
      {(!ai || !!result?.plans.length) && ["기능 이해", "대화 유도", "사이트 방문"].map((k, i) => (
        <details className={panel} key={k + (result?.plans[i]?.text ?? "")}>
          <summary className="cursor-pointer">{k} 중심</summary>
          {result?.plans[i] && <p className={muted}>근거 · {result.plans[i].reason}</p>}
          <Form op="전략 채택" data={{ kind: k, reason: result?.plans[i]?.reason ?? "" }} button="이 전략으로 설정">
            <textarea
              rows={5}
              name="text"
              className={field}
              required
              maxLength={5000}
              defaultValue={
                result?.plans[i]?.text ?? b.name +
                " · " +
                k +
                "\n대상 · " +
                b.features.slice(0, 150) +
                "\n콘텐츠 유형과 비율 · " +
                [
                  "기능 소개 50%, 사용법 질문 30%, 새로운 유형 20%",
                  "질문 50%, 사용 중 불편 30%, 기능 소개 20%",
                  "사용 사례 40%, 기능 소개 40%, 질문 20%",
                ][i] +
                "\n말투 · " +
                (b.mood ?? "담백하게")
              }
            />
          </Form>
        </details>
      ))}
    </>
  );
}
