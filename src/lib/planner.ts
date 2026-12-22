import {
  type Brand,
  type Studio,
  type Post,
  type Note,
  breakdown,
  kindLabel,
  channels,
  notify,
  slots,
  addDays,
  dateOf,
  day,
} from "./studio";
import { beforeEvent, eventCopy, eventLabel, noteAnchor, projectPromotion, promotion } from "./promotion";
import { nextFreeTime, sameSlot, type Slot } from "./slot";

import type { AiRequest } from "./quota";
import { generateText } from "./ai-text";
export { ensure, InputError } from "./input";
import { ensure, InputError } from "./input";
export function note(author: string, kind: string, text: string, reason = "", image = ""): Note {
  return { id: crypto.randomUUID(), author, kind, text, reason, image, at: new Date().toISOString() };
}
export function insights(s: Studio) {
  return channels.map((c) => ({ channel: c, groups: breakdown(s.posts, c) }));
}
export function observation(s: Studio) {
  return insights(s)
    .map(({ channel, groups }) => {
      const best = groups[0];
      if (!best) return channel + " · 게시 후 72시간이 지난 글의 집계가 아직 없습니다.";
      return (
        channel +
        " · " +
        kindLabel(best.kind) +
        " " +
        best.count +
        "건, 조회수 중앙값 " +
        best.views +
        "회, 답글·댓글 " +
        best.replies +
        "개. " +
        (best.views < 500 || best.count < 2
          ? "아직 판단하기 이릅니다."
          : "같은 유형으로 다른 주제를 다뤄 보세요. 게시한 시간과 주제에 따라 반응도 달라질 수 있습니다.")
      );
    })
    .join("\n");
}
const summaries = (s: Studio, b: Brand) => ({
  name: b.name,
  features: b.features,
  mood: b.mood,
  banned: s.banned,
  strategy: s.strategies[0]?.text,
  memory: s.memory.slice(0, 20).map((m) => m.text),
  metrics: insights(s),
  excluded: s.posts
    .filter((p) => p.status === "제외")
    .slice(0, 10)
    .map((p) => [p.text, p.reason]),
  previous: s.posts.slice(0, 25).map((p) => p.text.slice(0, 120)),
});
export async function advise(b: Brand, s: Studio, question: string, ai?: AiRequest) {
  const reply = await generateText(
    "질문에 직접 답하고 근거가 되는 수치를 제시합니다. 판단하기 어렵다면 어떤 자료가 부족한지 설명합니다. 다음 글 예시가 필요한 질문에만 예시를 적습니다. 기법 F22는 집계가 끝나기 전에 결론을 내리지 않는 방법, S28은 반응이 좋았던 유형에 새 유형을 섞는 실험입니다.",
    { ...summaries(s, b), question },
    ai,
  );
  return (
    reply ??
    observation(s) +
      "\n\n" +
      (/시간|요일/.test(question)
        ? "같은 유형을 서로 다른 요일에 올리고 72시간 뒤 숫자를 기록하세요."
        : /가입|전환/.test(question)
          ? "글마다 다른 추적 링크를 넣고 클릭과 가입 사이의 이탈을 확인하세요."
          : "다음 글은 소재함에서 확인할 수 있는 기능이나 사용자 반응 하나를 골라 구체적으로 소개해 보세요.")
  );
}
// 기존 분류를 그대로 저장해 이전 게시물과 성과를 비교할 수 있게 한다.
const kinds = ["불편 공감", "기능 소개", "질문", "사용 장면", "서비스 소개"];

/** AI가 연결되기 전에는 실제 입력에 있는 문장만 고른다. */
function sourceText(source: string, omitted: Set<string>, limit: number, short: boolean, preferWhole: boolean) {
  const whole = source.trim();
  const sentences = whole.split(/(?<=[.!?。！？])\s+|\n+/).map((text) => text.trim()).filter(Boolean);
  const used = (text: string) => [...omitted].some((previous) => previous.includes(text));
  if (preferWhole || sentences.length <= 4 || /신청|모집|모임|참여|행사|참가비/.test(whole))
    return whole.length <= limit && !used(whole) ? whole : "";
  const unused = sentences.filter((text) => /[.!?。！？]$/.test(text) && text.length <= limit && !used(text));
  if (short) unused.sort((a, b) => a.length - b.length);
  return unused[0] ?? "";
}

function compose(
  b: Brand,
  s: Studio,
  slot: Slot,
  author: string,
  index: number,
  material?: Note,
  old?: Post,
  tone = "",
  proven = 0,
): Post {
  const source = material?.text || (old?.source === "직접 작성" ? old.text : old?.source) || b.features;
  const group = breakdown(s.posts, slot.channel)[0];
  const repeat = group && group.views >= 500 && group.count >= 2 && index < proven && kinds.includes(group.kind);
  const kind = old?.kind ?? material?.kind ?? (repeat ? group.kind : kinds[index % kinds.length]);
  const excluded = s.posts.filter((p) => p.reason && p.status === "제외").slice(0, 3);
  const why =
    (material ? "선택한 소재" : repeat ? "게시 후 72시간 반응이 좋았던 유형 다시 시도" : "새로운 유형 시험") +
    " · " +
    (b.mood || "기본 말투") +
    (excluded.length ? " · 제외 사유 " + excluded.map((p) => p.reason).join(", ") : "");
  const omitted = new Set(s.posts.flatMap((p) => [p.text, ...p.history]));
  const short = /짧|간단|간결/.test(tone);
  const limit = slot.channel === "스레드" ? 450 : 1200;
  const event = old?.event ?? (material ? promotion(source, noteAnchor(material))
    : old ? promotion(source, old.date) : projectPromotion(b, s, dateOf()));
  const text = event ? eventCopy(source, slot.channel, omitted, tone, !!old)
    : sourceText(source, omitted, limit, short, Boolean(material));
  return {
    ...slot,
    id: crypto.randomUUID(),
    status: "초안",
    author,
    kind: event ? "행사 안내" : kind,
    source,
    event,
    noteId: material?.id ?? old?.noteId,
    tone,
    why: event ? eventLabel(event) + " 게시 · 원문의 일정과 참여 조건을 함께 담았습니다." : why,
    text,
    history: [],
    revision: 0,
    image: material?.image || old?.image || "",
    images: old?.images,
    video: old?.video,
    alt: old?.alt ?? "",
    ai: old?.ai ?? false,
  };
}
async function enhance(b: Brand, s: Studio, batch: Post[], ai?: AiRequest) {
  // 날짜와 신청 조건이 있는 글은 원문을 그대로 조합해 모델이 숫자를 바꾸지 않게 한다.
  const posts = batch.filter((p) => !p.event);
  if (!posts.length) return;
  const raw = await generateText(
    "각 항목의 순서와 개수를 유지해 게시글 본문 문자열 JSON 배열만 반환합니다. 스레드는 450자 안쪽 대화체로, 인스타그램은 별도 구성과 해시태그로 작성합니다. 각 글은 다른 글을 읽지 않아도 주제와 행동 방법을 알 수 있게 완결합니다. 작성자의 홍보 요청을 그대로 인용하지 않습니다. source의 사실만 사용하고 다른 글과 같은 이야기를 반복하지 않습니다. tone의 수정 요청과 사용자가 선호하는 문체를 따릅니다. 기능이나 실제 사례를 바로 소개하고, 범용 도입문이나 근거 없는 질문, 인위적인 감탄사로 글을 채우지 않습니다.",
    {
      ...summaries(s, b),
      items: posts.map(({ kind, source, channel, tone, history }) => ({ kind: kindLabel(kind), source, channel, tone, history })),
    },
    ai,
  );
  if (!raw) return;
  const texts = JSON.parse(raw.replace(/^```(?:json)?|```$/g, "").trim());
  ensure(Array.isArray(texts) && texts.length === posts.length, "초안 수가 맞지 않습니다. 다시 시도해 주세요.");
  posts.forEach((p, i) => {
    ensure(typeof texts[i] === "string" && texts[i].trim() && texts[i].length <= 5000);
    p.text = texts[i].trim();
  });
}
// 뒤 묶음이 실패하면 완성한 묶음만 남긴다. 실패한 묶음의 기본 문안은 게시하지 않는다.
async function enhanceBatches(b: Brand, s: Studio, drafts: Post[], ai?: AiRequest) {
  for (let i = 0; i < drafts.length; i += 6) {
    try {
      await enhance(b, s, drafts.slice(i, i + 6), ai);
    } catch (error) {
      if (!i) throw error;
      const remaining = drafts.length - i;
      drafts.splice(i);
      const reason = error instanceof InputError ? error.message : "AI 응답을 확인하지 못했습니다.";
      return remaining + "개는 처리하지 못했습니다. " + reason;
    }
  }
}

export async function generate(
  b: Brand,
  s: Studio,
  author: string,
  options: { material?: Note; original?: Post; channel?: Slot["channel"]; from?: string; days?: number; onPartial?: (reason: string) => void } = {},
  ai?: AiRequest,
) {
  const { material, original, channel = "스레드", from = addDays(dateOf(), 1), days } = options;
  const projectEvent = projectPromotion(b, s, dateOf());
  const targets =
    material || original
      ? [{ channel: original?.channel ?? channel, date: from, time: "10:00" }]
      : slots(s, from, days).filter((x) => !s.posts.some((p) => p.status !== "제외" && sameSlot(p, x)));
  const batch: Post[] = [];
  const materials = s.notes.filter((n) => n.kind !== "스레드 레퍼런스");
  for (const [i, slot] of targets.entries()) {
    const item =
      material ?? (!original && !projectEvent && i % 5 === 1 ? materials[Math.floor(i / 5) % Math.max(materials.length, 1)] : undefined);
    const p = compose(
      b,
      { ...s, posts: [...batch, ...s.posts] },
      slot,
      author,
      i,
      item,
      original,
      original?.reason,
      targets.length - Math.round(targets.length * 0.3),
    );
    if (material || original) {
      const taken = s.posts.filter((q) => q.status !== "제외");
      if (taken.some((q) => sameSlot(q, p))) {
        const free = nextFreeTime(p, taken);
        if (!free) continue;
        p.time = free;
      }
    }
    if (p.event && (!beforeEvent(p, p.event) || !p.text)) continue;
    batch.push(p);
  }
  const partial = await enhanceBatches(b, s, batch, ai);
  if (partial) options.onPartial?.(partial);
  const used = new Set(s.posts.flatMap((p) => [p.text, ...p.history]));
  const unique = batch.filter((p) => {
    if (!p.text || used.has(p.text)) return false;
    used.add(p.text);
    return true;
  });
  if (unique.length) {
    s.posts.unshift(...unique);
    notify(s, "초안", "새 초안 " + unique.length + "개를 검토해 주세요.", "drafts");
  }
  return unique;
}
export async function remake(b: Brand, s: Studio, posts: Post[], tone: string, ai?: AiRequest) {
  const drafts: Post[] = [];
  for (const p of posts) {
    ensure(p.status === "초안" && p.revision < 10, "초안마다 최대 10회까지 다시 만들 수 있습니다.");
    const { channel, date, time } = p;
    const next = compose(b, { ...s, posts: [...s.posts, ...drafts] }, { channel, date, time }, p.author, 0, undefined, p, tone);
    ensure(!next.event || beforeEvent(p, next.event), "행사 전으로 게시 시간을 먼저 바꿔 주세요.");
    drafts.push({ ...p, event: next.event, eventReview: false, text: next.text,
      why: next.why, history: [...p.history, p.text], tone, revision: p.revision + 1 });
  }
  const partial = await enhanceBatches(b, s, drafts, ai);
  ensure(
    drafts.every((p) => Boolean(p.text) && !p.history.includes(p.text) && !s.posts.some((q) => q.id !== p.id && q.text === p.text)) &&
      new Set(drafts.map((p) => p.text)).size === drafts.length,
    "다른 내용을 만들 소재가 부족합니다. 소재를 추가하거나 직접 수정해 주세요.",
  );
  drafts.forEach((draft, index) => Object.assign(posts[index], draft));
  return { count: drafts.length, partial };
}
export function report(s: Studio, start: number, end: number) {
  const rows = s.posts.filter((p) => p.published && Date.parse(p.published) >= start && Date.parse(p.published) < end);
  const visits = s.dashboard.ga4?.filter(
    (r) => r.group === "날짜별 방문 / 가입" && r.label >= dateOf(start) && r.label < dateOf(end),
  );
  const ga = visits?.length
    ? "GA4 수집일 " +
      visits.length +
      "일 · 방문 " +
      visits.reduce((a, v) => a + v.value, 0) +
      "회 · 가입 " +
      visits.reduce((a, v) => a + (v.extra ?? 0), 0) +
      "건 (사이트 전체)\n"
    : "";
  return (
    ga +
    channels
      .map((c) => {
        const group = rows.filter((p) => p.channel === c);
        const m = group.flatMap((p) => (p.latest ? [p.latest] : []));
        const earlier = s.posts.filter(
          (p) =>
            p.channel === c && p.published && Date.parse(p.published) >= start - (end - start) && Date.parse(p.published) < start,
        );
        const ranked = group.filter((p) => p.snapshot).sort((a, b) => b.snapshot!.replies - a.snapshot!.replies);
        const show = (p: Post) => p.text.slice(0, 24) + " · 답글 " + p.snapshot!.replies + "개";
        const rank = ranked.length
          ? "\n답글 상위 · " +
            ranked.slice(0, 3).map(show).join(" / ") +
            (ranked.length > 3 ? "\n하위 · " + ranked.slice(3).reverse().slice(0, 3).map(show).join(" / ") : "")
          : "";
        return (
          c +
          " · 이전 기간 " +
          earlier.length +
          "개 · 게시 " +
          group.length +
          "개, 수집 " +
          m.length +
          "개" +
          (m.length
            ? " · 조회 " + m.reduce((a, v) => a + v.views, 0) + "회 · 답글·댓글 " + m.reduce((a, v) => a + v.replies, 0) + "개"
            : "") +
          "\n" +
          breakdown(group, c)
            .map(
              (g) =>
                kindLabel(g.kind) +
                " " +
                g.count +
                "건 · 조회수 중앙값 " +
                g.views +
                " · 답글 중앙값 " +
                g.replies +
                " · " +
                (g.count < 3 ? "데이터 더 모으기" : g.replies ? "같은 유형 더 시도하기" : "다른 유형도 시도하기"),
            )
            .join("\n") +
          rank
        );
      })
      .join("\n") +
    "\n" +
    dateOf(start) +
    " ~ " +
    dateOf(end - day)
  );
}
