"use client";

import Link from "next/link";
import { useState } from "react";
import { primaryButton, quietButton } from "../styles";
import { OTHER_PROJECT } from "./data";
import { EmailList, field } from "./email-list";
import { useDemo } from "./store";

const check = "flex min-h-11 items-center gap-2.5 sm:min-h-8";

const FIELDS = [
  ["name", "이름", ""],
  ["displayName", "표시 이름", "팀원에게 보이는 이름입니다. 비워 두면 이름으로 표시됩니다."],
] as const;

/** 로그인한 사람의 설정. 결과 메일은 프로젝트가 아니라 사람마다 따로 받는다. */
export function AccountSettings() {
  const { demo, set } = useDemo();
  const [account, setAccount] = useState(demo.account);
  const [saved, setSaved] = useState(false);
  const groups = [
    ["메일 받을 프로젝트", [demo.project.name, OTHER_PROJECT.name]],
    ["알림 받을 항목", ["3일 성과 분석 완료", "게시 실패 및 계정 연결 오류"]],
  ] as const;

  return (
    <>
      <h1 className="px-1 text-xl font-semibold">계정 설정</h1>
      <section className="mt-5 border-t border-line px-1 py-5">
        <h2 className="font-medium">내 정보</h2>
        <p className="mt-1 text-muted">로그인 이메일 {demo.account.email}</p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            set({ account: { ...account, name: account.name.trim(), displayName: account.displayName.trim() } });
            setSaved(true);
          }}
          className="mt-4 space-y-3"
        >
          {FIELDS.map(([key, label, hint]) => (
            <label key={key} className="block">
              <span className="font-medium text-ink">{label}</span>
              {hint && <span className="block text-muted">{hint}</span>}
              <input
                required={key === "name"}
                maxLength={40}
                placeholder={key === "displayName" ? account.name : undefined}
                value={account[key]}
                onChange={(event) => {
                  setAccount({ ...account, [key]: event.target.value });
                  setSaved(false);
                }}
                className={`${field} mt-1.5`}
              />
            </label>
          ))}
          <div className="flex items-center justify-end gap-3">
            <p role="status" className="empty:hidden">{saved ? "저장되었습니다." : ""}</p>
            <button type="submit" disabled={!account.name.trim()} className={primaryButton}>
              저장
            </button>
          </div>
        </form>
      </section>
      <section className="border-y border-line px-1 py-5">
        <label className="flex min-h-11 cursor-pointer items-center gap-4">
          <span className="mr-auto">
            <span className="block font-medium text-ink">결과 메일 받기</span>
            <span className="block text-muted">내 계정에만 적용되며 언제든 끌 수 있습니다.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={demo.emailOn}
            onChange={(event) => set({ emailOn: event.target.checked })}
            className="relative h-6 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-line-strong transition-colors before:absolute before:top-1 before:left-1 before:size-4 before:rounded-full before:bg-ink before:transition-transform checked:bg-accent checked:before:translate-x-4"
          />
        </label>
        {demo.emailOn && (
          <div className="mt-3">
            <p className="text-muted">팀원과 같은 주소를 등록해도 메일은 한 통만 보냅니다.</p>
            <EmailList label="결과를 받을 이메일" button="추가" emails={demo.emails} onChange={(emails) => set({ emails })} />
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {groups.map(([title, options]) => (
                <fieldset key={title}>
                  <legend className="mb-1 text-muted">{title}</legend>
                  {options.map((option) => (
                    <label key={option} className={check}>
                      <input type="checkbox" defaultChecked className="size-4 accent-accent" />
                      {option}
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
            <Link href="/demo/email" className={`${quietButton} mt-4`}>
              메일 미리보기
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
