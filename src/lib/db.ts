import "server-only";
import { aiOverview, encryptionReady } from "./quota";
import postgres from "postgres";
import { initial, type Brand, type Studio, type Provider, type Content } from "./studio";
import { supabaseEnv } from "./env";

const local = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const globalDb = globalThis as typeof globalThis & { studioDb?: postgres.Sql };
export function db() {
  const url = process.env.DATABASE_URL || (supabaseEnv().url === "http://127.0.0.1:54321" ? local : "");
  if (!url) throw Error("DATABASE_URL을 설정해 주세요.");
  return (globalDb.studioDb ??= postgres(url, { prepare: false, max: 4, idle_timeout: 15, connect_timeout: 6 }));
}
export type Tx = postgres.TransactionSql;
export type Access = Brand & { owner: boolean };
export async function access(sql: Tx, id: string, user: string, lock = false) {
  const [b] = await sql<
    Access[]
  >`select b.id,b.name,b.features,b.mood,b.link_url,(b.created_at at time zone 'Asia/Seoul')::date::text as "createdDate",a.owner from public.brand b join private.access a on a.brand=b.id where b.id=${id} and a.person=${user} ${lock ? sql`for update of b` : sql``}`;
  return b;
}
export async function studio(sql: Tx, id: string) {
  const [row] = await sql<{ state: Studio; version: number }[]>`select state,version from private.studio where brand=${id}`;
  return { s: { ...initial(), ...row?.state }, version: row?.version ?? 0 };
}
export async function save(sql: Tx, id: string, s: Studio) {
  await sql`insert into private.studio(brand,state,version) values(${id},${JSON.stringify(s)}::text::jsonb,1) on conflict(brand) do update set state=excluded.state,version=private.studio.version+1`;
}
export async function activity(sql: Tx, id: string, user: string | null, action: string, detail: unknown = null) {
  await sql`insert into private.activity (brand,person,action,detail) values(${id},${user},${action},${JSON.stringify(detail)}::text::jsonb)`;
}
type Person = { person: string; owner: boolean; email: string; label: string };
type Profile = { name: string; display: string; email: string; topics: string[]; projects: string[] };
export async function loadSpace(id: string, user: string) {
  return db().begin(async (sql) => {
    const brand = await access(sql, id, user);
    if (!brand) return null;
    const { s, version } = await studio(sql, id);
    const members = await sql<
      Person[]
    >`select a.person,a.owner,u.email,coalesce(nullif(p.display,''),nullif(p.name,''),u.email) as label from private.access a join auth.users u on u.id=a.person left join private.profile p on p.person=a.person where a.brand=${id} order by a.owner desc,u.email`;
    const invites = brand.owner
      ? await sql<
          { token: string; email: string; expires: string }[]
        >`select token,email,expires::text from private.invite where brand=${id} and expires>now()`
      : [];
    const history = await sql<
      { person: string; action: string; at: string }[]
    >`select person,action,at::text from private.activity where brand=${id} order by id desc limit 200`;
    const accounts = await sql<
      { provider: Provider; handle: string; expires: string; problem: string | null; scopes: string; remote: string }[]
    >`select provider,handle,expires::text,problem,scopes,remote from private.connection where brand=${id}`;
    const [profile] = await sql<Profile[]>`select name,display,email,projects,topics from private.profile where person=${user}`;
    const [personal] = await sql<
      { draft: Content | null; seen: string | null }[]
    >`select draft,seen::text from private.personal where brand=${id} and person=${user}`;
    const inbox = await sql<
      {
        id: string;
        provider: string;
        kind: string;
        sender: string;
        body: string;
        reply: string;
        category: string;
        created: string;
        resolved: boolean;
        outcome: string | null;
        blocked: boolean;
        sent: string | null;
      }[]
    >`select id,provider,kind,sender,body,reply,category,created::text,resolved,
 (select outcome from private.reply_attempt a where a.remote=i.remote and a.provider=i.provider and a.event=i.event and a.operation='send') sent,
 (select outcome from private.private_reply p where p.remote=i.remote and p.event=i.event) outcome,
 exists(select 1 from private.opt_out o where o.remote=i.remote and o.sender_id=i.sender_id) blocked
 from private.inbox i where brand=${id} order by resolved,category in ('질문','구매 신호','불만') desc,created desc limit 150`;
    const previews = brand.owner
      ? await sql<
          { id: string; post: string; body: string }[]
        >`select id,post,body from private.preview where brand=${id} and expires>now()`
      : [];
    const feedback = await sql<
      { post: string; body: string; sentence: number }[]
    >`select p.post,f.body,f.sentence from private.feedback f join private.preview p on f.preview=p.id where p.brand=${id} order by f.created`;
    const keys = await sql`select 1 from private.revenue_key where brand=${id}`;
    const links = await sql<
      {
        id: string;
        destination: string;
        label: string;
        listed: boolean;
        clicks: number;
        visits: number;
        signups: number;
        purchases: number;
        revenue: { currency: string; sales: string; refunds: string }[];
      }[]
    >`select id,destination,label,listed,clicks,
 (select count(*)::int from private.conversion where link=t.id and kind='visit') visits,
 (select count(*)::int from private.conversion where link=t.id and kind='sign_up') signups,
 (select count(*)::int from private.conversion where link=t.id and kind='purchase') purchases,
 coalesce((select jsonb_agg(totals order by currency) from (
   select currency, coalesce(sum(amount) filter (where kind='purchase'),0)::text sales,
     coalesce(sum(amount) filter (where kind='refund'),0)::text refunds
   from private.revenue where brand=t.brand and link=t.id group by currency
 ) totals), '[]'::jsonb) revenue
 from private.tracking t where brand=${id} order by created desc`;
    return {
      ...(await aiOverview(sql, id, brand.owner)),
      inbox: [...inbox],
      previews: [...previews],
      feedback: [...feedback],
      now: Date.now(),
      user,
      brand,
      s,
      version,
      members: [...members],
      invites: [...invites],
      history: [...history],
      accounts: [...accounts],
      links: [...links],
      revenueKey: keys.length > 0,
      revenueReady: encryptionReady(),
      profile: profile ?? null,
      personal: personal ?? null,
    };
  });
}
export type Space = NonNullable<Awaited<ReturnType<typeof loadSpace>>>;
