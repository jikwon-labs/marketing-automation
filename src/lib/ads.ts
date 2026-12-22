import "server-only";
import { get as httpsGet } from "node:https";
import { z } from "zod";
import { api, get, open, ApiError } from "./providers";
import { ensure } from "./input";

const graph = "https://graph.facebook.com/v27.0/";
export const numericId = z.string().regex(/^[1-9]\d{0,29}$/);
const amount = z.union([z.string().regex(/^\d+(\.\d+)?$/), z.number().nonnegative()]).transform(Number);
export type Rule = { budget: number; cost: number };
export type Campaign = {
  id: string;
  name: string;
  status: string;
  today?: { date: string; spend: number; clicks: number; purchases?: number };
};
export type Account = {
  brand: string;
  remote: string;
  currency: string;
  secret: string;
  expires: Date;
  rules: Record<string, Rule>;
  campaigns: Campaign[];
};

export function adsReady() {
  return !!(process.env.ADS_CLIENT_ID && process.env.ADS_CLIENT_SECRET && process.env.APP_URL &&
    /^[0-9a-f]{64}$/i.test(process.env.TOKEN_KEY ?? ""));
}
function app() {
  ensure(adsReady(), "광고 앱 키와 토큰 암호화 키를 설정해 주세요.");
  return {
    client_id: process.env.ADS_CLIENT_ID!,
    redirect_uri: process.env.APP_URL + "/connect/ads/callback",
  };
}
export function loginUrl(state: string) {
  return "https://www.facebook.com/v27.0/dialog/oauth?" +
    new URLSearchParams({ ...app(), state, scope: "ads_read,ads_management", response_type: "code" });
}
// 토큰 교환용 GET 주소에는 비밀 값이 포함돼 Next.js fetch 로그를 거치지 않는다.
function exchangeToken(params: Record<string, string>) {
  const url = graph + "oauth/access_token?" + new URLSearchParams(params);
  return new Promise<{ access_token: string; expires_in?: number }>((resolve, reject) => {
    const fail = () => reject(new Error("광고 계정 인증 실패"));
    const req = httpsGet(url, { signal: AbortSignal.timeout(12000) }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("error", fail);
      res.on("data", (chunk) => {
        body += chunk;
        if (body.length > 65536) res.destroy(new Error());
      });
      res.on("end", () => {
        try {
          if (res.statusCode !== 200) return fail();
          resolve(z.object({ access_token: z.string().min(1), expires_in: z.int().positive().optional() }).parse(JSON.parse(body)));
        } catch {
          fail();
        }
      });
    });
    req.on("error", fail);
  });
}
export async function exchangeAds(code: string, remote: string) {
  const { client_id, redirect_uri } = app();
  const client_secret = process.env.ADS_CLIENT_SECRET!;
  const first = await exchangeToken({ client_id, redirect_uri, client_secret, code });
  const token = await exchangeToken({
    client_id, client_secret, grant_type: "fb_exchange_token", fb_exchange_token: first.access_token,
  });
  const access = z.string().min(1).parse(token.access_token);
  const expires = new Date(Date.now() + z.int().positive().parse(token.expires_in) * 1000);
  const { name, currency } = await accountInfo(remote, access);
  // 연결을 저장하기 전에 이 계정의 캠페인을 실제로 읽을 수 있는지 확인한다.
  const check = await get(graph + "act_" + remote + "/campaigns", access, { fields: "id", limit: "1" });
  ensure(Array.isArray(check.data));
  return { name, currency, access, expires };
}

async function accountInfo(remote: string, token: string) {
  const account = await get(graph + "act_" + numericId.parse(remote), token, { fields: "id,name,currency,timezone_name" });
  ensure(account.id === "act_" + remote);
  return z.object({ name: z.string(), currency: z.string(), timezone_name: z.string().min(1) }).parse(account);
}
export function adsToken(a: Account) {
  ensure(adsReady() && +a.expires > Date.now(), "광고 앱 설정과 계정 연결을 확인해 주세요.");
  return open(a.secret, a.brand + ":ads:" + a.remote).access;
}

async function list<T>(path: string, token: string, params: Record<string, string>, schema: z.ZodType<T>) {
  const rows: T[] = [];
  let after = "";
  for (let i = 0; i < 20; i++) {
    const page = await get(graph + path, token, { ...params, limit: "100", ...(after ? { after } : {}) });
    rows.push(...z.array(schema).parse(page.data));
    if (!page.paging?.next) return rows;
    // 응답에 포함된 URL로 토큰을 보내지 않는다.
    after = z.string().min(1).parse(page.paging.cursors?.after);
  }
  throw Error("캠페인 조회 범위를 넘었습니다.");
}

const campaign = z.object({ id: numericId, name: z.string(), status: z.string(), account_id: numericId });
const insight = z.object({
  campaign_id: numericId, account_id: numericId, account_currency: z.string(), date_start: z.iso.date(),
  spend: amount, clicks: amount, actions: z.array(z.object({ action_type: z.string(), value: amount })).optional(),
});
export function localDate(zone: string) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(new Date());
}
export async function fetchCampaigns(a: Account) {
  const token = adsToken(a);
  const info = await accountInfo(a.remote, token);
  ensure(a.currency === info.currency);
  const base = "act_" + a.remote;
  const campaigns = await list(base + "/campaigns", token, { fields: "id,name,status,account_id" }, campaign);
  const insights = await list(base + "/insights", token, {
    level: "campaign", date_preset: "today", fields: "account_id,account_currency,campaign_id,spend,clicks,actions,date_start",
  }, insight);
  const date = localDate(info.timezone_name);
  const today = new Map<string, Campaign["today"]>();
  for (const r of insights) {
    ensure(r.account_id === a.remote && r.account_currency === a.currency && r.date_start === date);
    today.set(r.campaign_id, {
      date, spend: r.spend, clicks: r.clicks, purchases: r.actions?.find((v) => v.action_type === "omni_purchase")?.value,
    });
  }
  return {
    zone: info.timezone_name,
    rows: campaigns.map(({ id, name, status, account_id }) => {
      ensure(account_id === a.remote);
      return { id, name, status, today: today.get(id) };
    }),
  };
}

// 캠페인 예산 공유나 총예산을 쓰는 세트는 독립적인 일 예산을 검증할 수 없다.
export async function verifyBudget(a: Account, set: string, cap: number, expected: number) {
  ensure(a.currency === "KRW" && expected > 0 && expected <= cap, "일 예산은 프로젝트 상한 이내의 원화로 설정해 주세요.");
  const token = adsToken(a);
  const adset = await get(graph + numericId.parse(set), token, { fields: "id,account_id,campaign_id,daily_budget" });
  ensure(adset.id === set && adset.account_id === a.remote, "이 광고 계정에 속한 세트를 선택해 주세요.");
  const budget = amount.parse(adset.daily_budget);
  ensure(budget === expected && budget <= cap, "광고 관리자에 설정한 세트의 일 예산과 상한을 확인해 주세요.");
  const campaign = await get(graph + numericId.parse(adset.campaign_id), token, { fields: "id,account_id,daily_budget,lifetime_budget" });
  ensure(campaign.id === adset.campaign_id && campaign.account_id === a.remote &&
    Number(campaign.daily_budget ?? 0) === 0 && Number(campaign.lifetime_budget ?? 0) === 0,
    "이 계정에서 세트별로 예산을 설정한 캠페인을 선택해 주세요.");
}
function write(path: string, access: string, values: Record<string, string>) {
  return api(graph + path, {
    method: "POST", headers: { Authorization: "Bearer " + access }, body: new URLSearchParams(values),
  });
}
export async function instagramActor(a: Account, handle: string) {
  const users = await list("act_" + a.remote + "/connected_instagram_accounts", adsToken(a),
    { fields: "id,username" }, z.object({ id: numericId, username: z.string().optional() }));
  const matches = users.filter((u) => u.username?.toLowerCase() === handle.toLowerCase());
  ensure(matches.length === 1, "이 프로젝트의 인스타그램 계정을 광고 계정에도 연결해 주세요.");
  return matches[0].id;
}
export async function createPaused(a: Account, set: string, page: string, actor: string, media: string) {
  const token = adsToken(a);
  const base = "act_" + numericId.parse(a.remote);
  const creative = await write(base + "/adcreatives", token, {
    object_id: numericId.parse(page), instagram_user_id: numericId.parse(actor), source_instagram_media_id: numericId.parse(media),
  });
  const ad = await write(base + "/ads", token, {
    name: "모락 " + media, adset_id: numericId.parse(set),
    creative: JSON.stringify({ creative_id: numericId.parse(creative.id) }), status: "PAUSED",
  });
  return numericId.parse(ad.id);
}
export async function pauseCampaign(a: Account, id: string) {
  const r = await write(numericId.parse(id), adsToken(a), { status: "PAUSED" });
  ensure(r.success === true);
  return id;
}
export function pauseReason(c: Campaign, rule: Rule | undefined, currency: string, date: string) {
  if (!rule || c.status !== "ACTIVE" || !c.today || c.today.date !== date || currency !== "KRW") return;
  const { spend, purchases } = c.today;
  if (rule.budget > 0 && spend > rule.budget) return "지출 " + spend + "원, 기준 " + rule.budget + "원 초과";
  if (rule.cost > 0 && purchases && spend / purchases > rule.cost)
    return "구매당 " + Math.ceil(spend / purchases) + "원, 기준 " + rule.cost + "원 초과";
}
export async function attempt(operation: () => Promise<string>) {
  try {
    return { outcome: "성공", result: await operation() };
  } catch (error) {
    const rejected = error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 408;
    return { outcome: rejected ? "실패" : "확인 불가", result: null };
  }
}
