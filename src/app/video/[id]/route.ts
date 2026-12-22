import { z } from "zod";
import { db } from "@/lib/db";
import { supabaseEnv } from "@/lib/env";
import { requireUser } from "@/lib/supabase/server";
import { privateVideos, streamVideo } from "@/lib/video";
import { mp4Duration } from "@/lib/media-format";
import { maxVideoBytes } from "@/lib/post-check";
import { withProject } from "@/lib/project-action";
import { InputError } from "@/lib/input";

const request = z.discriminatedUnion("step", [
  z.object({ step: z.literal("start"), bytes: z.int().positive().max(maxVideoBytes), version: z.int().nonnegative() }),
  z.object({ step: z.literal("finish"), video: z.uuid(), version: z.int().nonnegative() }),
]);
const fail = (status: number) => new Response(null, { status });

export async function POST(req: Request, { params }: RouteContext<"/video/[id]">) {
  const { id } = await params;
  if (req.headers.get("sec-fetch-site") !== "same-origin" || !z.uuid().safeParse(id).success) return fail(403);
  const input = request.safeParse(await req.json().catch(() => null));
  if (!input.success) return fail(400);
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return fail(503);
  const args = input.data;
  try {
    if (args.step === "start") {
      const video = crypto.randomUUID();
      const path = id + "/" + video + ".mp4";
      await withProject(id, args.version, async () => undefined);
      const { data } = await (await privateVideos()).createSignedUploadUrl(path, { upsert: false });
      if (!data) return fail(503);
      await withProject(id, args.version, async ({ sql }) => {
        await sql`insert into private.video (id,brand,path,bytes)
          values (${video},${id},${path},${args.bytes})`;
      });
      return Response.json({ video, url: data.signedUrl, key: supabaseEnv().key }, { headers: { "Cache-Control": "no-store" } });
    }
    const file = await withProject(id, args.version, async ({ sql }) => {
      const [row] = await sql`select bytes,path from private.video where brand=${id} and id=${args.video} and not ready`;
      return row;
    });
    if (!file) return fail(404);
    const storage = await privateVideos();
    const { data } = await storage.download(file.path, {}, { signal: AbortSignal.timeout(45000), cache: "no-store" });
    if (!data || data.type !== "video/mp4" || data.size !== Number(file.bytes)) return fail(422);
    const duration = mp4Duration(Buffer.from(await data.arrayBuffer()));
    if (!duration) return fail(422);
    await withProject(id, args.version, async ({ sql }) => {
      await sql`update private.video set ready=true,duration=${duration} where brand=${id} and id=${args.video}`;
    });
    return new Response(null, { status: 204 });
  } catch (error) {
    return fail(error instanceof InputError ? 403 : 503);
  }
}

export async function GET(req: Request, { params }: RouteContext<"/video/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return fail(404);
  const { userId } = await requireUser();
  const [file] = await db()`select path from private.video v where id=${id} and ready
    and exists(select 1 from private.access a where a.brand=v.brand and a.person=${userId})`;
  return file ? streamVideo(file.path, req.headers.get("range")) : fail(404);
}
