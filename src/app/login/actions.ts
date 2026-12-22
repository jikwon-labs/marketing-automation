"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { email: string; error?: string; sent?: boolean };

export async function sendLoginLink(_previous: LoginState, formData: FormData): Promise<LoginState> {
  if (process.env.GOOGLE_LOGIN === "1") return { email: "", error: "Google로 로그인해 주세요." };
  const raw = formData.get("email");
  const email = typeof raw === "string" ? raw.trim() : "";
  if (!z.email().safeParse(email).success) {
    return { email, error: "이메일 주소를 다시 확인해 주세요." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email });
  if (error) {
    console.error("로그인 메일 보내기 실패", error.code, error.status);
    return {
      email,
      error:
        error.status === 429
          ? "로그인 링크 요청 횟수를 초과했습니다. 잠시 후 다시 시도해 주세요."
          : "이메일을 전송하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    };
  }
  return { email, sent: true };
}
