import { z } from "zod";
import { access, db } from "@/lib/db";
import { signature } from "@/lib/media";
import { createClient, requireUser } from "@/lib/supabase/server";
export async function POST(req: Request, { params }: RouteContext<"/media/[id]">) {
  const { id } = await params;
  if (
    !z.uuid().safeParse(id).success ||
    req.headers.get("content-type") !== "image/jpeg" ||
    req.headers.get("sec-fetch-site") !== "same-origin"
  )
    return new Response(null, { status: 400 });
  const { userId } = await requireUser();
  const bytes = Buffer.from(await req.arrayBuffer());
  if (
    bytes.length < 4 ||
    bytes.length > 4000000 ||
    bytes.readUInt16BE(0) !== 0xffd8 ||
    bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
  )
    return new Response(null, { status: 400 });
  return db().begin(async (sql) => {
    if (!(await access(sql, id, userId))) return new Response(null, { status: 403 });
    const [file] = await sql`insert into private.asset(brand,mime,body) values(${id},'image/jpeg',${bytes}) returning id`;
    return Response.json({ url: "/media/" + file.id });
  });
}
export async function GET(req: Request, { params }: RouteContext<"/media/[id]">) {
  const { id } = await params;
  const q = new URL(req.url).searchParams;
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404 });
  const expires = Number(q.get("expires"));
  const signed = process.env.CRON_SECRET && expires > Date.now() && signature(id, expires) === q.get("signature");
  const sub = signed ? null : (await (await createClient()).auth.getClaims()).data?.claims.sub;
  if (!sub && !signed) return new Response(null, { status: 404 });
  const [file] =
    await db()`select body,mime from private.asset where id=${id} and (${!!signed} or exists(select 1 from private.access a where a.brand=asset.brand and a.person=${sub ?? null}))`;
  return file
    ? new Response(file.body, {
        headers: { "Content-Type": file.mime, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
      })
    : new Response(null, { status: 404 });
}
