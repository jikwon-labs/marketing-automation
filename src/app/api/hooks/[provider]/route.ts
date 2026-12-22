import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { decodeWebhook, classify } from "@/lib/inbox";
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  if (
    !process.env.WEBHOOK_VERIFY_TOKEN ||
    q.get("hub.verify_token") !== process.env.WEBHOOK_VERIFY_TOKEN ||
    q.get("hub.mode") !== "subscribe"
  )
    return new Response(null, { status: 403 });
  return new Response(q.get("hub.challenge"), { headers: { "Content-Type": "text/plain" } });
}
export async function POST(request: Request, { params }: RouteContext<"/api/hooks/[provider]">) {
  const { provider } = await params;
  const secret =
    provider === "instagram"
      ? process.env.INSTAGRAM_CLIENT_SECRET
      : provider === "threads"
        ? process.env.THREADS_CLIENT_SECRET
        : null;
  if (!secret || !process.env.WEBHOOK_VERIFY_TOKEN) return new Response(null, { status: 403 });
  const body = await request.text();
  const expected = Buffer.from("sha256=" + createHmac("sha256", secret).update(body).digest("hex"));
  const actual = Buffer.from(request.headers.get("x-hub-signature-256") ?? "");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return new Response(null, { status: 403 });
  const events = decodeWebhook(provider, JSON.parse(body));
  for (const e of events) {
    const [category, reply] = classify(e.body);
    if (provider === "instagram" && e.senderId && /수신\s?거부|그만|^stop$/i.test(e.body.trim())) {
      await db()`insert into private.opt_out(remote,sender_id) select remote,${e.senderId} from private.connection where provider='instagram' and remote=${e.account} on conflict do nothing`;
    }
    await db()`insert into private.inbox(brand,provider,event,kind,sender,body,category,reply,created,remote,sender_id)
 select brand,provider,${e.event},${e.kind},${e.sender},${e.body},${category},${reply},${e.at},remote,${e.senderId ?? null} from private.connection where provider=${provider} and remote=${e.account} on conflict do nothing`;
  }
  return new Response("OK");
}
