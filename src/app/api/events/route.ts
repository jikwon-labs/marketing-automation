import { z } from "zod";
import { db } from "@/lib/db";
export async function POST(request: Request) {
  const value = z
    .object({ link: z.uuid(), event: z.uuid(), kind: z.enum(["visit", "sign_up", "purchase"]) })
    .safeParse(await request.json().catch(() => null));
  if (!value.success) return new Response(null, { status: 400 });
  const { link, event, kind } = value.data;
  const [row] = await db()`select destination from private.tracking where id=${link}`;
  if (!row || new URL(row.destination).origin !== request.headers.get("origin")) return new Response(null, { status: 403 });
  await db()`insert into private.conversion(link,event,kind) values(${link},${event},${kind}) on conflict do nothing`;
  return new Response(null, { status: 204 });
}
