import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { db } from "./db";
import { type Provider, type Row, type Post, type Metrics, dateOf, day } from "./studio";
import { parseAges, type FollowerAges } from "./follower-ages";
import { fitsImage } from "./media-format";
import { checkMedia } from "./post-check";
import { signedVideo } from "./video";
import { publicMedia } from "./media";

export const isGoogle = (p: Provider) => p === "ga4" || p === "gsc";
const perms = {
  threads: "threads_basic,threads_content_publish,threads_manage_insights",
  instagram: "instagram_business_basic,instagram_business_content_publish,instagram_business_manage_insights",
  ga4: "https://www.googleapis.com/auth/analytics.readonly",
  gsc: "https://www.googleapis.com/auth/webmasters.readonly",
};
export function config(p: Provider) {
  const key = isGoogle(p) ? "GOOGLE" : p.toUpperCase();
  const instagram = p === "instagram";
  const base = instagram ? "https://graph.instagram.com" : "https://graph.threads.com";
  return {
    client_id: process.env[key + "_CLIENT_ID"]!,
    client_secret: process.env[key + "_CLIENT_SECRET"]!,
    redirect_uri: process.env.APP_URL + "/connect/" + p + "/callback",
    scope:
      perms[p] +
      (p === "threads" && process.env.THREADS_EXTRAS === "1" ? ",threads_share_to_instagram,threads_keyword_search" : "") +
      (process.env.WEBHOOK_VERIFY_TOKEN && !isGoogle(p)
        ? instagram
          ? ",instagram_business_manage_comments,instagram_business_manage_messages"
          : ",threads_read_replies,threads_manage_replies,threads_manage_mentions"
        : ""),
    base,
    api: base + (instagram ? "/" + (process.env.INSTAGRAM_VERSION || "v25.0") : "/v1.0"),
    auth: isGoogle(p)
      ? "https://accounts.google.com/o/oauth2/v2/auth"
      : instagram
        ? "https://www.instagram.com/oauth/authorize"
        : "https://threads.com/oauth/authorize",
    token: isGoogle(p)
      ? "https://oauth2.googleapis.com/token"
      : instagram
        ? "https://api.instagram.com/oauth/access_token"
        : base + "/oauth/access_token",
  };
}
export function available(p: Provider) {
  const c = config(p);
  return !!(process.env.APP_URL && c.client_id && c.client_secret && /^[a-f0-9]{64}$/i.test(process.env.TOKEN_KEY ?? ""));
}
export function authorize(p: Provider, state: string) {
  const { auth, client_id, redirect_uri, scope } = config(p);
  const params = new URLSearchParams({ client_id, redirect_uri, scope, state, response_type: "code" });
  if (isGoogle(p)) {
    params.set("access_type", "offline");
    params.set("prompt", "consent");
  }
  return auth + "?" + params;
}
type Tokens = { access: string; refresh?: string };
export function seal(tokens: Tokens, context: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(process.env.TOKEN_KEY!, "hex"), iv);
  cipher.setAAD(Buffer.from(context));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(tokens)), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64");
}
export function open(encoded: string, context: string): Tokens {
  const bytes = Buffer.from(encoded, "base64");
  const decipher = createDecipheriv("aes-256-gcm", Buffer.from(process.env.TOKEN_KEY!, "hex"), bytes.subarray(0, 12));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString());
}
export class ApiError extends Error {
  constructor(
    public status: number,
    public wait: number,
    public code?: number,
  ) {
    super("API " + status);
  }
}
export async function api(url: string, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000) });
  const result = await r.json().catch(() => null);
  if (!r.ok || result?.error) throw new ApiError(r.status, Number(r.headers.get("retry-after")) || 900, result?.error?.code);
  if (!result) throw Error("응답을 읽을 수 없습니다.");
  return result;
}
export function get(url: string, access: string, params: Record<string, string> = {}) {
  return api(url + "?" + new URLSearchParams(params), { headers: { Authorization: "Bearer " + access } });
}
export async function exchange(p: Provider, code: string) {
  const { client_id, client_secret, redirect_uri, token, scope, base, api: graph } = config(p);
  const first = await api(token, {
    method: "POST",
    body: new URLSearchParams({ client_id, client_secret, redirect_uri, code, grant_type: "authorization_code" }),
  });
  if (!first.access_token) throw Error();
  if (isGoogle(p)) {
    if (!first.refresh_token) throw Error();
    return {
      handle: "Google",
      remote: p,
      scopes: first.scope || scope,
      tokens: { access: first.access_token, refresh: first.refresh_token },
      seconds: first.expires_in,
    };
  }
  const long = await api(
    base +
      "/access_token?" +
      new URLSearchParams({
        grant_type: p === "threads" ? "th_exchange_token" : "ig_exchange_token",
        client_secret,
        access_token: first.access_token,
      }),
  );
  const me = await get(graph + "/me", long.access_token, { fields: p === "threads" ? "id,username" : "user_id,username" });
  const id = me.user_id ?? me.id;
  if (!id || !long.access_token || !me.username) throw Error();
  return {
    handle: me.username,
    remote: String(id),
    scopes: first.permissions?.toString() || scope,
    tokens: { access: long.access_token },
    seconds: long.expires_in,
  };
}
export type Connection = {
  brand: string;
  provider: Provider;
  remote: string;
  secret: string;
  expires: Date;
  problem: string | null;
};
export class TemporaryTokenError extends Error {}

export async function tokenFor(a: Connection) {
  const p = a.provider,
    ctx = a.brand + p;
  const t = open(a.secret, ctx);
  if (+a.expires > Date.now() + (isGoogle(p) ? 300000 : 7 * day)) return t.access;
  const { token, client_id, client_secret, base } = config(p);
  let r: { access_token: string; expires_in: number };
  try {
    r = isGoogle(p)
      ? await api(token, {
          method: "POST",
          body: new URLSearchParams({ client_id, client_secret, grant_type: "refresh_token", refresh_token: t.refresh! }),
        })
      : await api(
          base +
            "/refresh_access_token?" +
            new URLSearchParams({
              access_token: t.access,
              grant_type: p === "threads" ? "th_refresh_token" : "ig_refresh_token",
            }),
        );
    if (!r.access_token || !r.expires_in) throw Error();
  } catch (error) {
    if (
      error instanceof ApiError &&
      ![4, 17, 32, 613].includes(error.code ?? 0) &&
      (error.code === 190 || [400, 401, 403].includes(error.status))
    )
      throw error;
    if (+a.expires > Date.now()) return t.access;
    throw new TemporaryTokenError();
  }
  t.access = r.access_token;
  const updated =
    await db()`update private.connection set secret=${seal(t, ctx)},expires=${new Date(Date.now() + r.expires_in * 1000)},problem=null where brand=${a.brand} and provider=${p} and secret=${a.secret} returning secret,expires`;
  if (!updated.length) throw new TemporaryTokenError();
  Object.assign(a, updated[0]);
  return t.access;
}
type Result = {
  status: "게시됨" | "실패" | "확인 불가" | "예약";
  container?: string;
  remote?: string;
  error?: string;
  until?: number;
  retryable?: boolean;
};
export async function publish(a: Connection, access: string, p: Post): Promise<Result> {
  const threads = a.provider === "threads";
  const { api: graph } = config(a.provider);
  const root = graph + "/" + a.remote;
  const headers = { Authorization: "Bearer " + access };
  const form = new URLSearchParams();
  if (threads) {
    form.set("media_type", p.image ? "IMAGE" : "TEXT");
    form.set("text", p.text);
    const opt = p.thread;
    if (opt?.topic) form.set("topic_tag", opt.topic);
    if (opt?.reply) form.set("reply_control", opt.reply);
    if (opt?.approveReplies) form.set("enable_reply_approvals", "true");
    if (opt?.ghost) form.set("is_ghost_post", "true");
    if (opt?.story) form.set("crossreshare_to_ig", "true");
    if (opt?.spoiler) form.set("is_spoiler_media", "true");
    if (opt?.poll?.trim()) {
      const [a, b, c, d] = opt.poll
        .trim()
        .split("\n")
        .map((t) => t.trim());
      form.set("poll_attachment", JSON.stringify({ option_a: a, option_b: b, option_c: c, option_d: d }));
    }
  } else form.set("caption", p.text);
  if (p.ai) form.set(threads ? "is_made_with_ai" : "is_ai_generated", "true");
  const create = async (body: URLSearchParams) => {
    const result = await api(root + (threads ? "/threads" : "/media"), { method: "POST", body, headers });
    if (typeof result.id !== "string" || !result.id) throw Error();
    return result.id as string;
  };
  const mediaIssue = checkMedia(p)[0];
  if (mediaIssue) return { status: "실패", error: mediaIssue.message };
  const images = p.images?.length ? p.images : p.image ? [{ image: p.image, alt: p.alt }] : [];
  let sent = false,
    creatingVideo = false,
    remote: string | undefined;
  try {
    if (p.video && !p.container) {
      form.set("media_type", threads ? "VIDEO" : "REELS");
      try {
        form.set("video_url", await signedVideo(a.brand, p.video));
      } catch {
        return { status: "실패", error: "동영상 파일과 비공개 저장소 설정을 확인해 주세요." };
      }
      creatingVideo = true;
      return { status: "예약", container: await create(form) };
    }
    if (p.video && (!p.containerAt || Date.now() - p.containerAt > day))
      return { status: "실패", error: "동영상 준비 시간이 만료됐습니다. 파일을 확인해 주세요." };
    for (const { image } of images) {
      const [asset] = await db()`select body from private.asset where brand=${a.brand} and id=${image.slice(7)}`;
      if (!asset || !fitsImage(asset.body, p.channel))
        return { status: "실패", error: "이미지의 형식과 비율을 확인해 주세요. 인스타그램은 4:5부터 1.91:1까지 지원합니다." };
    }
    if (images.length > 1) {
      const children: string[] = [];
      for (const { image, alt } of images) {
        const child = new URLSearchParams({ image_url: publicMedia(image), is_carousel_item: "true" });
        if (threads) child.set("media_type", "IMAGE");
        if (alt) child.set("alt_text", alt);
        children.push(await create(child));
      }
      form.set("media_type", "CAROUSEL");
      form.set("children", children.join(","));
    } else if (p.image) {
      form.set("image_url", publicMedia(p.image));
      if (p.alt) form.set("alt_text", p.alt);
    }
    const container = p.video && p.container ? p.container : await create(form);
    let ready = false;
    for (let i = 0; i < 8; i++) {
      const check = await get(graph + "/" + container, access, { fields: threads ? "status" : "status_code" });
      const status = threads ? check.status : check.status_code;
      if (status === "FINISHED") {
        ready = true;
        break;
      }
      if (status === "PUBLISHED") return { status: "확인 불가", error: "이미 게시된 글입니다. SNS에서 확인해 주세요." };
      if (status === "ERROR" || status === "EXPIRED") break;
      if (p.video) return { status: "예약", container };
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    if (!ready) return { status: "실패", error: "게시할 내용을 준비하지 못했습니다. 첨부 파일과 형식을 확인해 주세요." };
    sent = true;
    const result = await api(root + (threads ? "/threads_publish" : "/media_publish"), {
      method: "POST",
      headers,
      body: new URLSearchParams({ creation_id: container }),
    });
    remote = result.id;
    if (remote && (await get(graph + "/" + remote, access, { fields: "id" })).id === remote)
      return { status: "게시됨", remote };
    throw Error();
  } catch (e) {
    const definite = !sent || (!remote && e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 408);
    const limited = e instanceof ApiError && (e.status === 429 || [4, 17, 32, 613].includes(e.code ?? 0));
    return {
      remote,
      retryable: !creatingVideo && definite && (limited || (!sent && (!(e instanceof ApiError) || e.status >= 500))),
      status: definite ? "실패" : "확인 불가",
      error: definite
        ? limited
          ? "요청 한도에 도달했습니다."
          : "SNS에서 게시를 허용하지 않았습니다. 계정 권한과 게시 내용을 확인해 주세요."
        : "SNS에서 글이 실제로 올라갔는지 확인해 주세요.",
      until: limited ? Date.now() + e.wait * 1000 : undefined,
    };
  }
}
type Insight = { name: string; values?: { value: number }[]; total_value?: { value: number } };
const read = (list: Insight[], name: string) => {
  const item = list.find((v) => v.name === name);
  return item?.total_value?.value ?? item?.values?.[0]?.value;
};
export async function metrics(a: Connection, token: string, id: string): Promise<Metrics | undefined> {
  const t = a.provider === "threads";
  const { data } = await get(config(a.provider).api + "/" + id + "/insights", token, {
    metric: t ? "views,likes,replies,shares" : "views,likes,comments,shares",
  });
  const views = read(data, "views"),
    replies = read(data, t ? "replies" : "comments");
  if (typeof views !== "number" || typeof replies !== "number") return;
  return { views, replies, likes: read(data, "likes"), shares: read(data, "shares"), at: new Date().toISOString() };
}
async function followerAges(url: string, token: string, threads: boolean, count?: number): Promise<FollowerAges> {
  if (count != null && count < 100)
    return { rows: [], reason: "팔로워가 100명 이상일 때 연령대를 볼 수 있습니다." };
  const params: Record<string, string> = { metric: "follower_demographics", breakdown: "age" };
  if (!threads) Object.assign(params, { period: "lifetime", metric_type: "total_value", timeframe: "this_month" });
  try {
    return parseAges(await get(url, token, params));
  } catch {
    return { rows: [], reason: "연령대를 가져오지 못했습니다. 연결을 점검하거나 다음 수집을 기다려 주세요." };
  }
}
export async function social(a: Connection, token: string, onAges?: (ages: FollowerAges) => void) {
  const t = a.provider === "threads";
  const root = config(a.provider).api + "/" + a.remote;
  const rows: Row[] = [];
  const quota = await get(root + (t ? "/threads_publishing_limit" : "/content_publishing_limit"), token, {
    fields: "quota_usage,config",
  }).catch(() => null);
  const q = quota?.data?.[0];
  if (q) rows.push({ label: "게시 한도 사용량", value: q.quota_usage, extra: q.config?.quota_total });
  if (!t) {
    const account = await get(root, token, { fields: "followers_count" });
    if (typeof account.followers_count === "number") rows.push({ label: "팔로워", value: account.followers_count });
  }
  const insights = root + (t ? "/threads_insights" : "/insights");
  const response = await get(
    insights,
    token,
    t
      ? { metric: "followers_count,views,likes,replies,reposts,quotes" }
      : { metric: "reach,likes,comments,shares", period: "day", metric_type: "total_value" },
  );
  for (const [key, label] of Object.entries({
    followers_count: "팔로워",
    views: "조회",
    reach: "도달",
    likes: "좋아요",
    comments: "댓글",
    replies: "답글",
    shares: "공유",
    reposts: "리포스트",
    quotes: "인용",
  })) {
    const value = read(response.data, key);
    if (typeof value === "number") rows.push({ label, value });
  }
  onAges?.(await followerAges(insights, token, t, rows.find((r) => r.label === "팔로워")?.value));
  return rows;
}
function googlePost(url: string, access: string, data: unknown) {
  return api(url, {
    method: "POST",
    headers: { Authorization: "Bearer " + access, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}
type Ga = { dimensionValues: { value: string }[]; metricValues: { value: string }[] };
type SearchRow = { keys: string[]; clicks: number; impressions: number };
export async function google(p: Provider, access: string, target: string) {
  const rows: Row[] = [];
  if (p === "ga4") {
    for (const [dim, group] of [
      ["date", "날짜별 방문 / 가입"],
      ["sessionSourceMedium", "유입 경로 · 방문 / 가입"],
      ["landingPage", "처음 본 페이지 · 방문 / 가입"],
      ["sessionManualAdContent", "UTM 콘텐츠 · 방문 / 가입"],
    ]) {
      const url = "https://analyticsdata.googleapis.com/v1beta/properties/" + target + ":runReport";
      const query = {
        dateRanges: [{ startDate: "27daysAgo", endDate: "today" }],
        dimensions: [{ name: dim }],
        limit: "100",
      };
      const sessions = await googlePost(url, access, { ...query, metrics: [{ name: "sessions" }] });
      const signs = await googlePost(url, access, {
        ...query,
        metrics: [{ name: "eventCount" }],
        dimensionFilter: { filter: { fieldName: "eventName", stringFilter: { value: "sign_up", matchType: "EXACT" } } },
      });
      for (const r of (sessions.rows ?? []) as Ga[]) {
        const label = r.dimensionValues[0].value;
        rows.push({
          label: dim === "date" ? label.replace(/^(....)(..)(..)$/, "$1-$2-$3") : label,
          group,
          value: +r.metricValues[0].value,
          extra: Number(signs.rows?.find((v: Ga) => v.dimensionValues[0].value === label)?.metricValues[0].value ?? 0),
        });
      }
    }
  } else {
    for (const [dim, group] of [
      ["query", "검색어 · 노출 / 클릭"],
      ["page", "검색 결과 페이지 · 노출 / 클릭"],
      ["date", "날짜별 노출 / 클릭"],
    ]) {
      const query = (offset: number) =>
        googlePost(
          "https://www.googleapis.com/webmasters/v3/sites/" + encodeURIComponent(target) + "/searchAnalytics/query",
          access,
          {
            startDate: dateOf(Date.now() - (30 + offset) * day),
            endDate: dateOf(Date.now() - (3 + offset) * day),
            dimensions: [dim],
            rowLimit: 100,
          },
        );
      const current = await query(0);
      const old = dim === "query" ? await query(28) : null;
      for (const r of (current.rows ?? []) as SearchRow[])
        rows.push({
          label: r.keys[0],
          group,
          value: r.impressions,
          extra: r.clicks,
          previous: old?.rows?.find((v: SearchRow) => v.keys[0] === r.keys[0])?.impressions,
        });
    }
  }
  return rows;
}

export async function searchThreads(token: string, query: string) {
  const result = await get(config("threads").api + "/keyword_search", token, {
    q: query,
    search_mode: "KEYWORD",
    search_type: "RECENT",
    fields: "id,username,text,permalink",
    limit: "10",
  });
  return (result.data ?? []) as { id: string; username: string; text?: string; permalink?: string }[];
}

export async function privateReply(remote: string, token: string, comment: string, text: string) {
  const result = await api(config("instagram").api + "/" + remote + "/messages", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ recipient: { comment_id: comment }, message: { text } }),
  });
  return result.message_id ? "발송됨" : "확인 불가";
}
