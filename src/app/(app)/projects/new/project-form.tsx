"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { LIMITS, MOODS, type ProjectValues } from "@/lib/project-input";
import { inputBox, primaryButton } from "../../../styles";
import { createProject, type NewProjectState } from "./actions";

const empty = { name: "", features: "", mood: "" };
type Props = { action?: (state: NewProjectState, formData: FormData) => Promise<NewProjectState>; values?: ProjectValues; button?: string };

export function ProjectForm({ action: submit = createProject, values = empty, button = "프로젝트 만들기" }: Props) {
  const [state, action, pending] = useActionState(submit, { values, errors: {} });
  const [mood, setMood] = useState(values.mood);
  const formRef = useRef<HTMLFormElement>(null);
  const message =
    state.errors.name ??
    state.errors.features ??
    (state.failed ? "프로젝트를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요." : undefined);

  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  return (
    <form ref={formRef} action={action} noValidate>
      <div className={inputBox}>
        <input
          name="name"
          aria-label="프로젝트 이름"
          placeholder="프로젝트 이름"
          autoComplete="off"
          maxLength={LIMITS.name}
          defaultValue={state.values.name}
          aria-invalid={state.errors.name ? true : undefined}
          aria-describedby={state.errors.name ? "project-error" : undefined}
          className="w-full bg-transparent px-4 pt-3.5 pb-1 text-base font-semibold text-ink outline-none"
        />
        <textarea
          name="features"
          aria-label="서비스 설명"
          placeholder="어떤 서비스인지, 누가 주로 사용하는지 알려주세요. 웹사이트 주소를 함께 입력해도 좋아요."
          rows={3}
          maxLength={LIMITS.features}
          defaultValue={state.values.features}
          aria-invalid={state.errors.features ? true : undefined}
          aria-describedby={state.errors.features ? "project-error" : undefined}
          className="field-sizing-content block max-h-80 min-h-20 w-full resize-none bg-transparent px-4 py-1 text-base leading-relaxed text-ink outline-none sm:text-sm sm:leading-relaxed"
        />
        <div className="flex justify-end p-2.5">
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? "생성 중" : button}
          </button>
        </div>
      </div>
      <div role="group" aria-label="콘텐츠 톤 (선택)" className="mt-3 flex flex-wrap justify-center gap-2">
        {MOODS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={mood === option}
            onClick={() => setMood(mood === option ? "" : option)}
            className="min-h-11 rounded-lg border border-line px-3 font-medium transition-colors hover:bg-hover aria-pressed:border-focus aria-pressed:bg-accent/25 aria-pressed:text-ink sm:min-h-8"
          >
            {option}
          </button>
        ))}
      </div>
      <input type="hidden" name="mood" value={mood} />
      {message && (
        <p id="project-error" role="alert" className="mt-4 text-center text-danger">
          {message}
        </p>
      )}
    </form>
  );
}
