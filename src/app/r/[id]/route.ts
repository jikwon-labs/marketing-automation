import { z } from "zod";
import { db } from "@/lib/db";
export async function GET(request: Request, { params }: RouteContext<"/r/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404 });
  const preview =
    request.method === "HEAD" ||
    /bot|preview|crawler|spider|facebookexternalhit|slack|kakao/i.test(request.headers.get("user-agent") ?? "");
  const [link] =
    await db()`with updated as (update private.tracking set clicks=clicks+${preview ? 0 : 1},previews=previews+${preview ? 1 : 0} where id=${id} returning destination,id), recorded as (insert into private.hit(link,preview) select id,${preview} from updated) select destination from updated`;
  if (!link) return new Response(null, { status: 404 });
  return new Response(null, {
    status: 302,
    headers: { location: link.destination, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
