"use client";

import { Check, Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { primaryButton, quietButton } from "../styles";
import { dayLabel, MEMORY_KINDS, TODAY, type Memory, type MemoryKind } from "./data";
import { field } from "./email-list";
import { useDemo } from "./store";

const HINTS: Record<MemoryKind, string> = {
  "선호하는 말투": "예: 존댓말로 짧게 쓰기",
  "반응이 좋았던 주제": "예: 가계부를 포기한 경험",
  "자주 수정하는 표현": '예: "간편하게" 대신 "3초 만에"',
  "고객이 반복해서 묻는 질문": "예: 환불은 어떻게 하나요?",
};

/** AI 가 이 서비스에 대해 기억하는 것. 근거를 함께 보여 주고 사람이 고치거나 지울 수 있다. */
export function MemoryPage() {
  const { demo, nameOf, set, addMaterial } = useDemo();
  const [adding, setAdding] = useState<MemoryKind>();
  const [editingId, setEditingId] = useState<string>();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const me = { by: demo.account.email, date: TODAY };
  const save = (memories: Memory[]) => {
    set({ memories });
    setAdding(undefined);
    setEditingId(undefined);
  };

  return (
    <>
      <h1 className="px-1 text-xl font-semibold">AI 메모리</h1>
      <p className="mt-1.5 px-1 text-muted">수정 내역과 게시물 반응을 보고 AI가 배운 내용입니다. 다음 콘텐츠를 만들 때 반영되며, 틀린 내용은 고치거나 지울 수 있어요.</p>
      {MEMORY_KINDS.map((kind) => (
        <section key={kind} aria-label={kind} className="mt-8">
          <div className="flex items-center px-1">
            <h2 className="mr-auto font-medium">{kind}</h2>
            <button type="button" aria-label={`${kind} 추가`} onClick={() => setAdding(adding === kind ? undefined : kind)} className={`${quietButton} gap-1 border-transparent px-2 text-muted`}>
              <Plus aria-hidden className="size-4" />
              추가
            </button>
          </div>
          <ul className="mt-1 divide-y divide-line border-y border-line">
            {adding === kind && (
              <li className="py-3">
                <MemoryForm
                  hint={HINTS[kind]}
                  onCancel={() => setAdding(undefined)}
                  onSave={(text, note) => save([{ id: `memory-${Date.now()}`, kind, text, note, ...me }, ...demo.memories])}
                />
              </li>
            )}
            {demo.memories.filter((memory) => memory.kind === kind).map((memory) => (
              <li key={memory.id} className="px-1 py-3">
                {editingId === memory.id ? (
                  <MemoryForm
                    initial={memory}
                    hint={HINTS[kind]}
                    onCancel={() => setEditingId(undefined)}
                    onSave={(text, note) => save(demo.memories.map((other) => (other.id === memory.id ? { ...other, text, note, edited: me } : other)))}
                  />
                ) : (
                  <div className="flex items-start gap-1">
                    <div className="mr-auto min-w-0">
                      <p className="text-base text-ink">{memory.text}</p>
                      {memory.reason && <p className="mt-0.5">{memory.reason}</p>}
                      {memory.note && <p className="mt-0.5 whitespace-pre-line">메모: {memory.note}</p>}
                      <p className="mt-1 text-muted">
                        {nameOf(memory.by)} · {dayLabel(memory.date)} 추가
                        {memory.edited && ` · ${nameOf(memory.edited.by)}, ${dayLabel(memory.edited.date)} 수정`}
                      </p>
                      {kind === "고객이 반복해서 묻는 질문" &&
                        (savedIds.includes(memory.id) ? (
                          <p role="status" className="mt-2 flex min-h-8 items-center gap-1.5">
                            <Check aria-hidden className="size-4 text-ok" />
                            소재함에 저장했습니다
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              addMaterial({ kind: "사용자 피드백", text: `자주 받는 질문: ${memory.text}` });
                              setSavedIds([...savedIds, memory.id]);
                            }}
                            className={`${quietButton} mt-2`}
                          >
                            소재로 저장
                          </button>
                        ))}
                    </div>
                    <button type="button" aria-label={`${memory.text} 수정`} onClick={() => setEditingId(memory.id)} className={`${quietButton} border-transparent px-2`}>
                      <Pencil aria-hidden className="size-4" />
                    </button>
                    <button type="button" aria-label={`${memory.text} 삭제`} onClick={() => save(demo.memories.filter((other) => other.id !== memory.id))} className={`${quietButton} border-transparent px-2`}>
                      <X aria-hidden className="size-4" />
                    </button>
                  </div>
                )}
              </li>
            ))}
            {adding !== kind && !demo.memories.some((memory) => memory.kind === kind) && <li className="px-1 py-3 text-muted">아직 기억하는 내용이 없습니다.</li>}
          </ul>
        </section>
      ))}
    </>
  );
}

type FormProps = { initial?: { text: string; note?: string }; hint: string; onSave: (text: string, note?: string) => void; onCancel: () => void };

function MemoryForm({ initial, hint, onSave, onCancel }: FormProps) {
  const [text, setText] = useState(initial?.text ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) onSave(text.trim(), note.trim() || undefined);
      }}
      className="space-y-2"
    >
      <input autoFocus aria-label="기억할 내용" placeholder={hint} maxLength={200} value={text} onChange={(event) => setText(event.target.value)} className={field} />
      <textarea
        aria-label="추가한 이유 메모 (선택)"
        placeholder="왜 추가하는지 메모를 남겨 보세요 (선택)"
        rows={2}
        maxLength={300}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        className={`${field} block resize-none`}
      />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={quietButton}>
          취소
        </button>
        <button type="submit" disabled={!text.trim()} className={primaryButton}>
          저장
        </button>
      </div>
    </form>
  );
}
