import { z } from "zod";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { access, db, activity, studio, save } from "@/lib/db";
import { clearDelivery, providers, notify, providerOf } from "@/lib/studio";
import { exchange, available, seal } from "@/lib/providers";
export async function GET(request: Request, { params }: RouteContext<"/connect/[provider]/callback">) {
  const { userId } = await requireUser();
  const p = z.enum(providers).parse((await params).provider);
  const q = new URL(request.url).searchParams,
    jar = await cookies();
  const key = "connect-" + p;
  const [state, id, user] = (jar.get(key)?.value ?? "").split(".");
  if (!state || q.get("state") !== state || user !== userId || !available(p) || !z.uuid().safeParse(id).success)
    return new Response(null, { status: 403 });
  jar.delete(key);
  const target = "/projects/" + id;
  let onboard = false;
  try {
    const code = q.get("code");
    if (!code) throw Error();
    const result = await exchange(p, code);
    await db().begin(async (sql) => {
      if (!(await access(sql, id, userId, true))?.owner) throw Error();
      const { s } = await studio(sql, id);
      onboard = s.setup === 3;
      await sql`insert into private.connection(brand,provider,remote,handle,secret,expires,scopes) values(${id},${p},${result.remote},${result.handle},${seal(result.tokens, id + p)},${new Date(Date.now() + result.seconds * 1000)},${result.scopes}) on conflict(brand,provider) do update set remote=excluded.remote,handle=excluded.handle,secret=excluded.secret,expires=excluded.expires,scopes=excluded.scopes,problem=null`;
      s.lastSync = undefined;
      delete s.dashboard[p];
      delete s.ages?.[p];
      delete s.audience[p];
      delete s.auto[p];
      if (p === "instagram") delete s.rule;
      for (const post of s.posts)
        if (post.status === "예약" && providerOf(post.channel) === p && post.account !== result.remote) clearDelivery(post);
      notify(s, "계정", result.handle + " 연결 완료", p);
      await save(sql, id, s);
      await activity(sql, id, userId, p + " 연결");
    });
  } catch {
    redirect(target + "?view=" + p + "&error=connect");
  }
  redirect(target + (onboard ? "" : "?view=" + p));
}
