"use client";

import { Check, ImagePlus, LoaderCircle, Sparkles, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { primaryButton, quietButton } from "../styles";
import { MATERIAL_KINDS, type MaterialKind } from "./data";
import { Segment } from "./segment";
import { useDemo } from "./store";

const FILTERS = ["전체", ...MATERIAL_KINDS] as const;

/** 개발하며 남긴 메모와 스크린샷을 모아 두고, 골라서 초안으로 만든다. */
export function Materials() {
  const { demo, addMaterial, removeMaterial, makeDraft } = useDemo();
  const [text, setText] = useState("");
  const [image, setImage] = useState<string>();
  const [kind, setKind] = useState<MaterialKind>("새 기능 출시");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("전체");
  const shown = demo.materials.filter((material) => filter === "전체" || material.kind === filter);

  return (
    <>
      <h1 className="px-1 text-xl font-semibold">소재함</h1>
      <p className="mt-1.5 px-1 text-muted">개발하면서 남긴 메모와 스크린샷을 AI가 홍보 콘텐츠로 만들어 드려요.</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim()) return;
          addMaterial({ kind, text: text.trim(), image });
          setText("");
          setImage(undefined);
          setFilter("전체");
        }}
        className="mt-5 rounded-xl border border-line-strong bg-raised p-3 shadow-box focus-within:border-focus"
      >
        <textarea
          aria-label="소재 메모"
          placeholder="오늘 무슨 일이 있었나요? 짧게 적어도 괜찮아요."
          value={text}
          maxLength={1000}
          onChange={(event) => setText(event.target.value)}
          className="field-sizing-content block max-h-60 min-h-16 w-full resize-none bg-transparent px-1.5 text-base leading-relaxed text-ink outline-none"
        />
        {image && (
          <div className="relative mt-2 w-fit">
            <Image unoptimized src={image} alt="첨부한 스크린샷" width={160} height={100} className="h-24 w-auto rounded-lg object-cover" />
            <button type="button" aria-label="스크린샷 삭제" onClick={() => setImage(undefined)} className="absolute top-1 right-1 inline-flex size-7 items-center justify-center rounded-md bg-page text-ink">
              <X aria-hidden className="size-4" />
            </button>
          </div>
        )}
        <div role="group" aria-label="소재 종류" className="mt-2 flex flex-wrap gap-1.5">
          {MATERIAL_KINDS.map((name) => (
            <button key={name} type="button" aria-pressed={name === kind} onClick={() => setKind(name)} className={`${quietButton} font-normal aria-pressed:border-focus aria-pressed:text-ink`}>
              {name}
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
          <label className={`${quietButton} cursor-pointer gap-1.5 has-focus-visible:outline-2 has-focus-visible:outline-focus`}>
            <ImagePlus aria-hidden className="size-4" />
            스크린샷 추가
            <input
              type="file"
              accept="image/jpeg,image/png"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) setImage(URL.createObjectURL(file));
                event.target.value = "";
              }}
            />
          </label>
          <button type="submit" disabled={!text.trim()} className={primaryButton}>
            소재 저장
          </button>
        </div>
      </form>

      <div className="mt-8 max-w-full overflow-x-auto">
        <Segment label="소재 종류별 보기" options={FILTERS} value={filter} onChange={setFilter} />
      </div>
      <ul aria-label="소재 목록" className="mt-3 divide-y divide-line border-y border-line">
        {shown.map((material) => (
          <li key={material.id} className="px-1 py-4">
            <div className="flex items-center gap-2 text-muted">
              <span className="font-medium text-body">{material.kind}</span>
              {material.when}
              <button type="button" aria-label="소재 삭제" onClick={() => removeMaterial(material.id)} className={`${quietButton} ml-auto border-transparent px-2`}>
                <X aria-hidden className="size-4" />
              </button>
            </div>
            <p className="mt-1 text-base leading-relaxed whitespace-pre-line text-ink">{material.text}</p>
            {material.image && <Image unoptimized src={material.image} alt="소재 스크린샷" width={240} height={150} className="mt-3 h-32 w-auto rounded-lg object-cover" />}
            <div role="status" className="mt-3 flex min-h-9 items-center gap-2">
              {material.state === "making" ? (
                <>
                  <LoaderCircle aria-hidden className="size-4 text-muted motion-safe:animate-spin" />
                  초안을 만들고 있어요
                </>
              ) : material.state === "done" ? (
                <>
                  <Check aria-hidden className="size-4 text-ok" />
                  초안이 준비됐어요
                  <Link href="/demo/drafts" className={`${quietButton} ml-auto`}>
                    초안 보기
                  </Link>
                </>
              ) : (
                <button type="button" onClick={() => makeDraft(material.id)} className={`${quietButton} gap-1.5`}>
                  <Sparkles aria-hidden className="size-4" />
                  초안 만들기
                </button>
              )}
            </div>
          </li>
        ))}
        {shown.length === 0 && <li className="px-1 py-4 text-muted">저장한 소재가 없습니다.</li>}
      </ul>
    </>
  );
}
