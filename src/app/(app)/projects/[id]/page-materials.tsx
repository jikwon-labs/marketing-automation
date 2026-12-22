"use client";

import { useState, useTransition } from "react";
import { quietButton } from "@/app/styles";
import { Action, muted, panel, row, useSpace } from "./shared";
import { pageMaterials } from "./quality-actions";

export function PageMaterials() {
  const { brand, version, s } = useSpace();
  const [pending, start] = useTransition();
  const [result, set] = useState<Awaited<ReturnType<typeof pageMaterials>>>();
  const url = brand.link_url;
  const host = url && URL.canParse(url) ? new URL(url).hostname : "";
  function read() {
    start(async () => {
      const value = await pageMaterials(brand.id, version).catch(() => ({
        lines: [], error: "페이지 응답을 받지 못했습니다. 다시 시도해 주세요.",
      }));
      set(value);
    });
  }
  return (
    <section className={panel + " wrap-anywhere"}>
      <h2>서비스 페이지에서 소재 찾기</h2>
      {url ? (
        <>
          <p className={muted}>{url}</p>
          <p className={muted}>페이지의 글을 가져옵니다. 내용을 확인하고 필요한 문장만 저장하세요.</p>
          <button className={quietButton} type="button" disabled={pending} onClick={read}>
            {pending ? "읽는 중" : "서비스 페이지 읽기"}
          </button>
        </>
      ) : <p className={muted}>프로젝트 설정의 서비스 설명에 공개 HTTPS 주소를 넣어 주세요.</p>}
      {result?.error && <p role="alert">{result.error}</p>}
      {!pending && result?.lines.map((text) => {
        const saved = s.notes.some((note) => note.text === text);
        return (
          <div className={row + " justify-between border-t border-line pt-2"} key={text}>
            <p>{text}</p>
            <Action op="소재 저장" disabled={saved} data={{ kind: "참고 자료", text, reason: "서비스 페이지 · " + host }}>
              {saved ? "저장됨" : "이 문장 저장"}
            </Action>
          </div>
        );
      })}
    </section>
  );
}
