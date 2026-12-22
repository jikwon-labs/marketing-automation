import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { z } from "zod";
export async function GET(request: Request) {
  if (process.env.GOOGLE_LOGIN !== "1" || !process.env.APP_URL) redirect("/login?error=google");
  const url = new URL(request.url);
  const client = await createClient();
  const jar = await cookies();
  const code = url.searchParams.get("code");
  if (code) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    const token = jar.get("join")?.value;
    jar.delete("join");
    redirect(error ? "/login?error=google" : z.uuid().safeParse(token).success ? "/join/" + token : "/");
  }
  if (url.searchParams.has("error")) redirect("/login?error=google");
  const join = url.searchParams.get("join");
  if (join && z.uuid().safeParse(join).success)
    jar.set("join", join, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 600,
      secure: process.env.APP_URL.startsWith("https:"),
    });
  else jar.delete("join");
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: process.env.APP_URL + "/auth/google", queryParams: { prompt: "select_account" } },
  });
  redirect(error || !data.url ? "/login?error=google" : data.url);
}
