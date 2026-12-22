"use client";

import { useActionState } from "react";
import { inputBox, primaryButton } from "../styles";
import { sendLoginLink, type LoginState } from "./actions";

type Props = {
  expired?: boolean;
  action?: (state: LoginState, formData: FormData) => Promise<LoginState>;
  initial?: LoginState;
};

export function LoginForm({ expired, action: submit = sendLoginLink, initial = { email: "" } }: Props) {
  const [state, action, pending] = useActionState(submit, initial);
  const error = state.error ?? (expired && !state.sent ? "로그인 링크가 만료되었거나 이미 사용되었습니다. 새 링크를 요청해 주세요." : undefined);

  return (
    <form action={action} noValidate>
      <h1 className="text-xl font-semibold">{state.sent ? "이메일을 확인해 주세요" : "마케팅 자동화 로그인"}</h1>
      {state.sent && (
        <p role="status" className="mt-1.5">
          로그인 링크를 {state.email} 주소로 보냈습니다.
        </p>
      )}
      <div className={`mt-5 flex items-center gap-2 p-1.5 ${inputBox}`}>
        <input
          name="email"
          type="email"
          aria-label="이메일"
          placeholder="이메일"
          autoComplete="email"
          defaultValue={state.email}
          aria-invalid={state.error ? true : undefined}
          aria-describedby={error ? "email-error" : undefined}
          className="min-h-11 w-full min-w-0 bg-transparent px-2.5 text-base text-ink outline-none sm:min-h-8 sm:text-sm"
        />
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "전송 중" : state.sent ? "링크 재전송" : "로그인 링크 받기"}
        </button>
      </div>
      {error && (
        <p id="email-error" role="alert" className="mt-3 text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
