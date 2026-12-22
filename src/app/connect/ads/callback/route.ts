import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { activity, save } from "@/lib/db";
import { withProject } from "@/lib/project-action";
import { exchangeAds, numericId } from "@/lib/ads";
import { seal } from "@/lib/providers";
import { ensure } from "@/lib/input";
import { requireUser } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const jar = await cookies();
  const [state, id, user, remote, version] = (jar.get("morak-ads")?.value ?? "").split(".");
  const q = new URL(request.url).searchParams;
  if (!state || q.get("state") !== state || !z.uuid().safeParse(id).success ||
    !numericId.safeParse(remote).success || user !== (await requireUser()).userId)
    return new Response(null, { status: 403 });
  jar.delete({ name: "morak-ads", path: "/connect/ads/callback" });
  const target = "/projects/" + id + "?view=campaigns";
  try {
    const code = q.get("code");
    ensure(code);
    const { name, currency, access, expires } = await exchangeAds(code, remote);
    await withProject(id, Number(version), async ({ sql, s }) => {
      const secret = seal({ access }, id + ":ads:" + remote);
      await sql`insert into private.ad_account(brand,remote,secret,expires,currency,name)
        values(${id},${remote},${secret},${expires},${currency},${name})
        on conflict(brand) do update set remote=excluded.remote,secret=excluded.secret,expires=excluded.expires,
        currency=excluded.currency,name=excluded.name,rules='{}',campaigns='[]',synced=null,problem=null`;
      await activity(sql, id, user, "광고 계정 연결");
      await save(sql, id, s);
    }, true);
  } catch {
    redirect(target + "&error=connect");
  }
  redirect(target);
}
