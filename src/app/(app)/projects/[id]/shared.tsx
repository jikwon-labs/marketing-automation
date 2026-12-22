"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import type { Space } from "@/lib/db";
import type { Provider } from "@/lib/studio";
import { primaryButton, quietButton } from "@/app/styles";
export type Props = Space & {
  connectError: boolean;
  projects: { name: string; id: string; image?: string; failed: number; waiting: number }[];
  ai: boolean;
  worker: boolean;
  mail: boolean;
  videoReady: boolean;
  available: Provider[];
  view: string;
  member: string;
};
export type Fields = Record<string, string>;
export type Run = (op: string, data?: FormData | Fields, success?: (savedSource?: string) => void) => void;
export const SpaceContext = createContext<(Props & { run: Run; pending: boolean; excluding?: string; name: (id: string) => string }) | null>(
  null,
);
export function useSpace() {
  return useContext(SpaceContext)!;
}
export const panel = "rounded-xl border border-line bg-raised p-4 space-y-3";
export const field =
  "block w-full min-w-0 rounded-lg border border-line-strong bg-page px-3 py-2 text-base text-ink focus:border-focus outline-none sm:text-sm";
export const row = "flex flex-wrap items-center gap-2";
export const title = "text-xl font-semibold";
export const muted = "text-muted text-sm";
export const sub = "font-semibold text-ink";
export function Action({
  op,
  data,
  children,
  primary,
  danger,
  disabled,
  done,
}: {
  op: string;
  data?: Fields;
  children?: ReactNode;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  done?: () => void;
}) {
  const { run, pending } = useSpace();
  return (
    <button
      type="button"
      disabled={disabled || pending}
      onClick={() => run(op, data, done)}
      className={(primary ? primaryButton : quietButton) + " disabled:opacity-50 " + (danger ? "text-danger" : "")}
    >
      {children ?? op}
    </button>
  );
}
export function Form({
  op,
  children,
  button = "저장",
  data = {},
  done,
  reset = false,
  danger = false,
  secondary,
  source,
  busy = false,
  before,
}: {
  op: string;
  children?: ReactNode;
  button?: string;
  data?: Fields;
  done?: () => void;
  reset?: boolean;
  danger?: boolean;
  secondary?: ReactNode;
  source?: string;
  busy?: boolean;
  before?: () => void;
}) {
  const { run, pending } = useSpace();
  const [original, setOriginal] = useState(source);
  const changed = original !== source;
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (changed || busy || pending) return;
        const el = e.currentTarget;
        const fd = new FormData(el);
        for (const [k, v] of Object.entries(data)) fd.set(k, v);
        before?.();
        run(op, fd, (savedSource) => {
          if (savedSource !== undefined) setOriginal(savedSource);
          if (reset) el.reset();
          done?.();
        });
      }}
    >
      {children}
      {source !== undefined && (
        <p role={changed ? "alert" : undefined} className={`fixed inset-x-4 bottom-32 z-40 mx-auto max-w-lg rounded-lg border border-line-strong bg-page p-3 shadow-box text-warn ${changed ? "" : "hidden"}`} aria-hidden={!changed}>
          편집하는 동안 내용이 바뀌었습니다. 입력한 내용을 복사해 둔 뒤 새로고침해 주세요.
        </p>
      )}
      <div className="flex items-center justify-end gap-3">
        {secondary}
        <button disabled={pending || changed || busy} className={danger ? quietButton + " text-danger" : primaryButton}>
          {button}
        </button>
      </div>
    </form>
  );
}
export function Copy({ path }: { path: string }) {
  return (
    <button
      type="button"
      className={quietButton}
      onClick={async (e) => {
        const el = e.currentTarget;
        const url = new URL(path, location.origin).href;
        try {
          await navigator.clipboard.writeText(url);
          el.textContent = "복사됨";
        } catch {
          window.prompt("주소 복사", url);
        }
      }}
    >
      링크 복사
    </button>
  );
}
