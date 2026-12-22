import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "로그인" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 pb-[12vh]">
      <div className="w-full max-w-sm">
        {process.env.GOOGLE_LOGIN === "1" ? (
          <>
            <h1 className="mb-5 text-xl font-semibold">마케팅 자동화 로그인</h1>
            <a
              href="/auth/google"
              className="flex min-h-11 items-center justify-center rounded-lg bg-white font-medium text-page"
            >
              Google로 로그인
            </a>
            {error && (
              <p role="alert" className="mt-3 text-danger">
                로그인하지 못했습니다. 다시 시도해 주세요.
              </p>
            )}
          </>
        ) : (
          <LoginForm expired={error === "link"} />
        )}
      </div>
    </main>
  );
}
