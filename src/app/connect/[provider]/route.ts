import { z } from "zod";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { access, db } from "@/lib/db";
import { providers } from "@/lib/studio";
import { authorize, available } from "@/lib/providers";
export async function GET(request: Request, { params }: RouteContext<"/connect/[provider]">) {
  const { userId } = await requireUser();
  const p = z.enum(providers).parse((await params).provider);
  const id = z.uuid().parse(new URL(request.url).searchParams.get("brand"));
  const owner = await db().begin(async (sql) => (await access(sql, id, userId))?.owner);
  if (!owner || !available(p)) return new Response(null, { status: 403 });
  const state = crypto.randomUUID();
  (await cookies()).set("connect-" + p, [state, id, userId].join("."), {
    path: "/",
    maxAge: 600,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.APP_URL!.startsWith("https:"),
  });
  redirect(authorize(p, state));
}
