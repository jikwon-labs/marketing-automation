import "server-only";
import { createClient } from "@supabase/supabase-js";
import { db } from "./db";
import { supabaseEnv } from "./env";
import { fitsVideo, maxVideoBytes } from "./post-check";

const bucket = "morak-videos";

export async function privateVideos() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw Error();
  const { storage } = createClient(supabaseEnv().url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data } = await storage.getBucket(bucket);
  // 잘못 공개된 버킷으로 업로드하거나 제한 없는 대형 파일을 내려받지 않는다.
  if (!data || data.public || !(Number(data.file_size_limit) > 0 && Number(data.file_size_limit) <= maxVideoBytes) ||
      data.allowed_mime_types?.length !== 1 || data.allowed_mime_types[0] !== "video/mp4") throw Error();
  return storage.from(bucket);
}

export async function signedVideo(brand: string, id: string) {
  const [video] = await db()`select path,bytes,duration from private.video where brand=${brand} and id=${id} and ready`;
  if (!video || !fitsVideo(Number(video.bytes), video.duration)) throw Error();
  const { data } = await (await privateVideos()).createSignedUrl(video.path, 3600);
  if (!data?.signedUrl) throw Error();
  return data.signedUrl;
}

// 미리보기에서는 서비스 키와 서명 주소를 브라우저에 전달하지 않는다.
export async function streamVideo(path: string, range: string | null) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.mp4$/.test(path)) return new Response(null, { status: 404 });
  const headers = new Headers({ apikey: key, Authorization: "Bearer " + key });
  if (range && /^bytes=\d*-\d*$/.test(range)) headers.set("Range", range);
  const response = await fetch(supabaseEnv().url + "/storage/v1/object/" + bucket + "/" + path, {
    redirect: "error", cache: "no-store", headers, signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) return new Response(null, { status: response.status === 416 ? 416 : 404 });
  const out = new Headers({
    "Content-Type": "video/mp4", "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store", "Accept-Ranges": "bytes",
  });
  for (const name of ["content-length", "content-range"]) {
    const value = response.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(response.body, { status: response.status, headers: out });
}
