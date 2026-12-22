import "server-only";
import { db, studio, type Tx } from "./db";
import { adsReady, attempt, fetchCampaigns, localDate, pauseCampaign, pauseReason, type Account } from "./ads";
import { ensure } from "./input";

export async function reserve(sql: Tx, a: Account, operation: string, target: string, reason: string) {
  const rows = await sql`insert into private.ad_action(brand,remote,operation,target,reason)
    values(${a.brand},${a.remote},${operation},${target},${reason}) on conflict do nothing returning target`;
  return !!rows.length;
}
export async function finish(a: Account, operation: string, target: string, work: () => Promise<string>) {
  const { outcome, result } = await attempt(work);
  await db()`update private.ad_action set outcome=${outcome},result=${result}
    where brand=${a.brand} and remote=${a.remote} and operation=${operation} and target=${target}`;
  return outcome;
}
export async function refreshAds(a: Account, automatic: boolean) {
  try {
    const { rows, zone } = await fetchCampaigns(a);
    const stored = await db()`update private.ad_account set campaigns=${JSON.stringify(rows)}::text::jsonb,
      synced=now(),problem=null where brand=${a.brand} and secret=${a.secret} returning remote`;
    ensure(stored.length, "광고 계정이 변경되었습니다.");
    if (!automatic) return;
    for (const c of rows) {
      const date = localDate(zone);
      const reason = pauseReason(c, a.rules[c.id], a.currency, date);
      if (!reason) continue;
      const target = c.id + ":" + date;
      const reserved = await db().begin(async (sql) => {
        await sql`select 1 from public.brand where id=${a.brand} for update`;
        const [current] = await sql<Account[]>`select * from private.ad_account where brand=${a.brand} and secret=${a.secret}`;
        if (!current || (await studio(sql, a.brand)).s.paused) return false;
        if (pauseReason(c, current.rules[c.id], current.currency, localDate(zone)) !== reason) return false;
        return reserve(sql, a, "정지", target, c.name + " · " + reason);
      });
      if (reserved) await finish(a, "정지", target, () => pauseCampaign(a, c.id));
    }
  } catch {
    await db()`update private.ad_account set synced=now(),problem='계정 권한과 만료 시각을 확인한 뒤 다시 불러오세요.'
      where brand=${a.brand} and secret=${a.secret}`;
  }
}
export async function syncAds(brand: string) {
  if (!adsReady()) return;
  const [account] = await db()<Account[]>`select * from private.ad_account where brand=${brand}
    and (synced is null or synced < now()-interval '15 minutes')`;
  if (account) await refreshAds(account, true);
}
