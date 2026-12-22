import { acceptRevenue } from "@/lib/revenue";

export async function POST(request: Request) {
  const status = await acceptRevenue(request).catch(() => 503);
  return new Response(null, { status });
}
