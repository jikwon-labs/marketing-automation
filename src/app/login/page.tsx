import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "로그인" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 pb-[12vh]">
      <div className="w-full max-w-sm">
        <LoginForm expired={error === "link"} />
      </div>
    </main>
  );
}
