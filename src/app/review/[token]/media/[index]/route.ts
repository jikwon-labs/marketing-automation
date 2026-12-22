import { z } from "zod";
import { db } from "@/lib/db";
import { streamVideo } from "@/lib/video";

const missing = () => new Response(null, { status: 404 });

// 링크를 만들 때 소유자가 선택한 첨부만 허용한다. 원본 주소는 넘기지 않는다.
export async function GET(request: Request, { params }: RouteContext<"/review/[token]/media/[index]">) {
  const { token, index } = await params;
  if (!z.uuid().safeParse(token).success) return missing();
  if (index === "video") {
    const [file] = await db()`select v.path from private.preview p join private.video v
      on v.brand=p.brand and v.id=(p.media->>'video')::uuid and v.ready
      where p.id=${token} and p.expires>now()`;
    return file ? streamVideo(file.path, request.headers.get("range")) : missing();
  }
  if (!/^(?:[0-9]|1[0-9])$/.test(index)) return missing();
  const [image] = await db()`select a.body from private.preview p join private.asset a
    on a.brand=p.brand and a.id=substring(p.media->'images'->${Number(index)}::integer->>'image' from 8)::uuid
    where p.id=${token} and p.expires>now()`;
  return image
    ? new Response(image.body, {
        headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
      })
    : missing();
}
