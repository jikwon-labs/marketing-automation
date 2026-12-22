"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { sameEmail } from "@/lib/mail-recipients";
import { quietButton } from "../styles";

export const field = "w-full rounded-lg border border-line-strong bg-page px-3 py-2 text-base text-ink outline-none focus:border-focus sm:text-sm";

/** 메일 주소를 더하고 빼는 목록. 팀원과 결과 메일이 함께 쓴다. */
export function EmailList({ label, button, emails, nameOf, onChange }: { label: string; button: string; emails: string[]; nameOf?: (email: string) => string; onChange: (emails: string[]) => void }) {
  const [error, setError] = useState("");
  return (
    <>
      <ul className="divide-y divide-line">
        {emails.map((email) => (
          <li key={email} className="flex min-h-11 items-center gap-3">
            <span className="min-w-0 truncate text-ink">
              {nameOf && nameOf(email) !== email ? (
                <>
                  {nameOf(email)} <span className="text-muted">{email}</span>
                </>
              ) : (
                email
              )}
            </span>
            <button type="button" aria-label={`${email} 삭제`} onClick={() => onChange(emails.filter((other) => other !== email))} className={`${quietButton} ml-auto border-transparent px-2`}>
              <X aria-hidden className="size-4" />
            </button>
          </li>
        ))}
      </ul>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const email = String(new FormData(form).get("email")).trim();
          if (!z.email().safeParse(email).success) return setError("이메일 주소를 다시 확인해 주세요.");
          if (emails.some((other) => sameEmail(other, email))) return setError("이미 등록된 이메일입니다.");
          setError("");
          onChange([...emails, email]);
          form.reset();
        }}
        className="mt-2 flex gap-2"
      >
        <input name="email" type="email" aria-label={label} placeholder={label} aria-invalid={error ? true : undefined} className={field} />
        <button type="submit" className={quietButton}>
          {button}
        </button>
      </form>
      {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
    </>
  );
}
