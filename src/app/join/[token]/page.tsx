import { redirect, notFound } from "next/navigation";
import { z } from "zod";
import Link from "next/link";
import { db, activity } from "@/lib/db";
import { createClient } from "@/lib/supabase/server";
import { primaryButton } from "@/app/styles";

async function eligible() {
  const client = await createClient();
  const { data } = await client.auth.getClaims();
  if (!data || !data.claims.amr?.some((v) => (typeof v === "string" ? v === "oauth" : v.method === "oauth"))) return;
  const {
    data: { user },
  } = await client.auth.getUser();
  if (user?.app_metadata.provider === "google" && user.email_confirmed_at && user.email)
    return { id: user.id, email: user.email.toLowerCase() };
}
async function accept(token: string) {
  "use server";
  const user = await eligible();
  if (!user) redirect("/join/" + token);
  const brand = await db().begin(async (sql) => {
    const [invite] =
      await sql`delete from private.invite where token=${z.uuid().parse(token)} and expires>now() and email=${user.email} returning brand`;
    if (!invite) return;
    const [already] = await sql`select 1 from private.access where brand=${invite.brand} and person=${user.id}`;
    if (!already) {
      await sql`insert into private.team(brand,person) values(${invite.brand},${user.id})`;
      await activity(sql, invite.brand, user.id, "팀 참여");
    }
    return invite.brand;
  });
  redirect(brand ? "/projects/" + brand : "/join/" + token);
}
export default async function Join({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  if (!z.uuid().safeParse(token).success) notFound();
  const [invite] =
    await db()`select i.email,b.name from private.invite i join public.brand b on b.id=i.brand where i.token=${token} and expires>now()`;
  const user = await eligible();
  return (
    <main className="mx-auto max-w-md space-y-5 px-6 pt-32">
      <h1 className="text-xl font-semibold">프로젝트 초대</h1>
      {!invite ? (
        <p>초대 링크가 만료됐거나 이미 사용한 링크입니다.</p>
      ) : user?.email === invite.email ? (
        <form action={accept.bind(null, token)}>
          <button className={primaryButton}>{invite.name} 팀에 참여</button>
        </form>
      ) : (
        <>
          <p>초대받은 이메일의 Google 계정으로 로그인해 주세요.</p>
          {process.env.GOOGLE_LOGIN === "1" ? (
            <a className={primaryButton} href={"/auth/google?join=" + token}>
              Google로 로그인
            </a>
          ) : (
            <p>Google 로그인 설정이 필요합니다.</p>
          )}
        </>
      )}
      <Link className="block underline" href="/">
        처음으로
      </Link>
    </main>
  );
}
