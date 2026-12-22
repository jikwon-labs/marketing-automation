import { DEFAULT_CADENCE, WEEKDAYS, type Cadence } from "./cadence";
import { checkMedia, checkPost, type Channel } from "./post-check";
import type { Slot } from "./slot";

export const channels = ["스레드", "인스타그램"] as const;
export const providers = ["threads", "instagram", "ga4", "gsc"] as const;
export type Provider = (typeof providers)[number];
export const providerOf = (channel: Channel) => (channel === "스레드" ? "threads" : "instagram");
/** 저장된 분류와 상태는 그대로 읽고 화면에서는 익숙한 말로 보여 준다. */
export function kindLabel(kind: string) {
  switch (kind) {
    case "불편 공감": return "사용 중 불편";
    case "사용 장면": return "사용 사례";
    case "스레드 레퍼런스": return "스레드 참고 글";
    default: return kind;
  }
}
export const postStatusLabel = (status: string) => status === "직접 하기" ? "직접 게시" : status;

export type Brand = { createdDate?: string; id: string; name: string; features: string; mood: string | null; link_url: string | null };
export type Metrics = { views: number; replies: number; likes?: number; shares?: number; at: string };
export type ThreadOptions = {
  topic?: string;
  poll?: string;
  approveReplies?: boolean;
  ghost?: boolean;
  spoiler?: boolean;
  story?: boolean;
  reply?: "everyone" | "accounts_you_follow" | "mentioned_only";
};
export type Content = Slot & {
  images?: { image: string; alt: string }[];
  video?: string;
  thread?: ThreadOptions;
  text: string;
  image: string;
  alt: string;
  kind: string;
  ai: boolean;
};
export type Post = Content & {
  event?: import("./promotion").Promotion;
  eventReview?: boolean;
  noteId?: string;
  id: string;
  status: "초안" | "제외" | "예약" | "게시 중" | "실패" | "확인 불가" | "게시됨" | "직접 하기";
  author: string;
  source: string;
  why: string;
  revision: number;
  history: string[];
  tone?: string;
  reason?: string;
  error?: string;
  published?: string;
  remote?: string;
  started?: string;
  container?: string;
  containerAt?: number;
  attempts?: number;
  retryAt?: number;
  snapshot?: Metrics;
  latest?: Metrics;
  checked?: number;
  metricsRetryAt?: number;
  account?: string;
};
export function clearDelivery(p: Post) {
  delete p.account;
  delete p.container;
  delete p.containerAt;
  delete p.retryAt;
  delete p.attempts;
  delete p.started;
  delete p.error;
}
export type Note = {
  id: string;
  kind: string;
  text: string;
  image: string;
  reason: string;
  author: string;
  at: string;
  editor?: string;
  updated?: string;
};
export type Notice = { id: string; mailEvent?: string; topic: string; text: string; at: string; page: string };
export const topics = ["초안", "예약", "게시", "성과", "소재", "조언", "계정"];
export type Studio = {
  featuresDate?: string;
  ages?: Partial<Record<Provider, { rows: Row[]; reason?: string }>>;
  logo?: string;
  brandColor?: string;
  typeface?: string;
  budget?: number;
  campaigns?: {
    id: string;
    name: string;
    budget: number;
    goal: number;
    active: boolean;
    spent: number;
    results: number;
    date?: string;
  }[];
  creators?: { id: string; name: string; code: string; url: string; stage: string; text: string }[];
  rule?: { remote: string; keyword: string; message: string; since: string };
  suggestions?: Note[];
  watch?: string;
  posts: Post[];
  notes: Note[];
  memory: Note[];
  strategies: Note[];
  notices: Notice[];
  reports: Note[];
  advice: Note[];
  cadence: Cadence;
  start: number;
  banned: string;
  paused: boolean;
  setup: number;
  lastWeek?: string;
  lastDay?: string;
  lastSync?: string;
  lastMonth?: string;
  feeds: string[];
  imported: string[];
  targets: Partial<Record<Provider, string>>;
  limits: Partial<Record<Provider, number>>;
  dashboard: Partial<Record<Provider, Row[]>>;
  audience: Partial<Record<Provider, Row[]>>;
  auto: Partial<Record<Provider, boolean>>;
};
export const projectSource = (b: Pick<Brand, "name" | "features" | "mood">, s: Studio) =>
  JSON.stringify([b.name, b.features, b.mood, s.logo, s.banned, s.brandColor, s.typeface]);

export function cadenceSource(s: Studio) {
  const { draftDay, channels: plan } = s.cadence;
  return JSON.stringify([draftDay, s.start, ...channels.map((c) => [plan[c].days, plan[c].perDay])]);
}

export type Row = { label: string; value: number; extra?: number; previous?: number; group?: string };
export function initial(): Studio {
  return {
    posts: [],
    notes: [],
    memory: [],
    strategies: [],
    notices: [],
    reports: [],
    advice: [],
    cadence: structuredClone(DEFAULT_CADENCE),
    start: 10,
    banned: "",
    paused: false,
    setup: 0,
    feeds: [],
    imported: [],
    targets: {},
    limits: {},
    dashboard: {},
    audience: {},
    auto: {},
  };
}
export function notify(
  s: Studio,
  topic: string,
  text: string,
  page: string,
  id: string = crypto.randomUUID(),
  occurrence?: string,
) {
  const mailEvent = occurrence ? id + ":" + occurrence : undefined;
  const notice = { id, mailEvent, topic, text, page, at: new Date().toISOString() };
  s.notices = [notice, ...s.notices.filter((n) => n.id !== id)].slice(0, 150);
}
export const day = 86400000;
export const kst = (time: number | string = Date.now()) =>
  new Date(+new Date(time) + 9 * 3600000).toISOString().slice(0, 16);
export const dateOf = (time?: number | string) => kst(time).slice(0, 10);
export const addDays = (date: string, num: number) => new Date(Date.parse(date) + num * day).toISOString().slice(0, 10);
export const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7;
export const instant = (p: Slot) => Date.parse(p.date + "T" + p.time + ":00+09:00");
export const stamp = (date: string) => kst(date).replace("T", " ");
export const emptyContent = (today: string): Content => ({
  channel: "스레드",
  text: "",
  date: addDays(today, 1),
  time: "10:00",
  kind: "직접 작성",
  image: "",
  alt: "",
  ai: false,
});
export function issues(c: Content, banned: string) {
  const list = checkPost(c.channel, c.text, !!(c.image || c.video));
  list.push(...checkMedia(c));
  if (!c.text.trim()) list.push({ message: "내용을 입력해 주세요." });
  for (const word of banned
    .split(/[,\n]/)
    .map((w) => w.trim())
    .filter(Boolean))
    if (c.text.includes(word)) list.push({ message: "금지 표현이 글에 들어 있습니다. " + word });
  if (c.channel === "스레드" && list.some((i) => i.message.startsWith("링크는")))
    list.push({ message: "링크를 줄이고 나머지는 게시 후 첫 답글로 옮겨 주세요." });
  if (c.channel === "스레드" && c.thread) {
    const { topic, poll, ghost, spoiler, story } = c.thread;
    if (topic && /[.&]/.test(topic)) list.push({ message: "주제 태그에는 마침표와 &를 쓸 수 없습니다." });
    if (ghost && c.thread.approveReplies) list.push({ message: "고스트 글에는 답글 승인을 설정할 수 없습니다." });
    if (ghost && (story || c.ai)) list.push({ message: "고스트 글은 스토리 공유나 AI 이미지 표시와 함께 쓸 수 없습니다." });
    if (spoiler && !c.image) list.push({ message: "스포일러로 가릴 이미지를 넣어 주세요." });
    if (poll?.trim()) {
      const choices = poll
        .trim()
        .split("\n")
        .map((t) => t.trim());
      if (choices.length < 2 || choices.length > 4 || choices.includes("") || new Set(choices).size !== choices.length)
        list.push({ message: "투표 선택지는 서로 다르게 2~4개 적어 주세요." });
      if (c.image || c.video || ghost || story) list.push({ message: "투표하려면 이미지, 동영상, 고스트 글, 스토리 공유를 빼 주세요." });
    }
  }
  if (c.ai && !/AI.*(생성|제작)/i.test(c.text))
    list.push({ message: "AI 이미지 표시가 필요합니다.", fix: { label: "표시 추가", text: c.text + "\n[AI 생성 이미지]" } });
  return list;
}
export function median(values: number[]) {
  const v = values.slice().sort((a, b) => a - b);
  return v.length ? (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2 : 0;
}
export function breakdown(posts: Post[], channel: Channel) {
  const rows = posts.filter((p) => p.channel === channel && p.status === "게시됨" && p.snapshot);
  return [...new Set(rows.map((p) => p.kind))]
    .map((kind) => {
      const group = rows.filter((p) => p.kind === kind).map((p) => p.snapshot!);
      return {
        kind,
        count: group.length,
        views: median(group.map((m) => m.views)),
        replies: median(group.map((m) => m.replies)),
      };
    })
    .sort((a, b) => b.replies - a.replies || b.views - a.views);
}
export function slots(s: Studio, from: string, days = 7) {
  const result: Slot[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    for (const channel of channels) {
      const { days, perDay } = s.cadence.channels[channel];
      if (days.includes(WEEKDAYS[weekday(date)]))
        for (let j = 0; j < perDay; j++) {
          const time = String(s.start + j * 4).padStart(2, "0") + ":00";
          result.push({ date, time, channel });
        }
    }
  }
  return result;
}
export function streak(s: Studio, channel: Channel, today: string) {
  const start = addDays(today, -weekday(today));
  const rows = s.posts.filter((p) => p.channel === channel && p.published).map((p) => dateOf(p.published));
  const count = (offset: number) =>
    rows.filter((d) => d >= addDays(start, offset * 7) && d < addDays(start, offset * 7 + 7)).length;
  const goal = s.cadence.channels[channel].days.length * s.cadence.channels[channel].perDay;
  let weeks = 0;
  if (goal) while (count(-weeks - 1) >= goal) weeks++;
  return { goal, weeks: weeks + Number(goal > 0 && count(0) >= goal), done: count(0) };
}

export const sentences = (text: string) => text.split(/(?<=[.!?。])\s+|\n+/).filter(Boolean);
