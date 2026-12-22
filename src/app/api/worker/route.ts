import { work } from "@/lib/worker";
export const maxDuration = 300;
export async function POST(request: Request) {
  if (!process.env.CRON_SECRET || request.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET)
    return new Response(null, { status: 401 });
  return Response.json(await work());
}
