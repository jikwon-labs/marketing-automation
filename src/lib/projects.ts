import "server-only";
import { cache } from "react";
import { requireUser } from "./supabase/server";
import { db } from "./db";

export const listProjects = cache(async () => {
  const { userId } = await requireUser();
  const result = await db()<{ id: string; name: string; image?: string; waiting: number; failed: number }[]>`
 select b.id,b.name,s.state->>'logo' as image,
 (select count(*)::int from jsonb_array_elements(s.state->'posts') p where p->>'status'='초안') waiting,
 (select count(*)::int from jsonb_array_elements(s.state->'posts') p where p->>'status' in ('확인 불가','실패')) failed
 from public.brand b join private.access a on a.brand=b.id left join private.studio s on s.brand=b.id
 where a.person=${userId} order by b.created_at desc`;
  return [...result];
});
