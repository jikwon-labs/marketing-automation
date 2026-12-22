import { clearDelivery, dateOf, kst, type Brand, type Post, type Studio } from "./studio";
import type { Slot } from "./slot";

export type Promotion = { date: string; time: string };
const pad = (n: number) => String(n).padStart(2, "0");
const calendar = /(?<!\d)(?:(\d{4})\s*(?:년|[-./])\s*)?(\d{1,2})\s*(?:월\s*|[-./])(\d{1,2})(?!\d)\s*일?/g;
const clock = /(오전|오후)?\s*(\d{1,2})(?:\s*시(?:\s*(\d{1,2})분|\s*(반))?|:(\d{2})|(?=\s*[~–-]\s*\d{1,2}시))/;
const purpose = /모임|행사|모집|참가|세미나|웨비나|워크숍|강연|설명회|특강|클래스|팝업스토어|페스티벌|공연|오픈런|사전\s*(예약|신청)|신청\s*마감/;

// 연도가 없는 날짜는 원문을 입력한 해에 고정한다. 지난 행사를 내년으로 미루지 않는다.
export function promotion(text: string, anchor: string): Promotion | undefined {
  if (!purpose.test(text) || /다녀왔|마쳤|마무리했|종료했|참여 후기/.test(text)) return;
  const dates = [...text.matchAll(calendar)].filter(([token, year]) => year || token.includes("월") || token.includes("/"));
  if (!dates.length) return;
  const invalid = { date: "", time: "" };
  const [match] = dates;
  const date = [match[1] || anchor.slice(0, 4), pad(+match[2]), pad(+match[3])].join("-");
  const parsed = Date.parse(date);
  if (dates.length !== 1 || !Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== date) return invalid;
  const after = text.slice(match.index + match[0].length).trimStart().split(/[.!?。\n]/)[0];
  const t = after.match(clock);
  if (!t) return { date, time: "00:00" };
  const [, period, hour, minute, half, digital] = t;
  const minutes = half ? 30 : Number(minute || digital || 0);
  if (+hour > 23 || minutes > 59 || (period && (+hour > 12 || +hour < 1))) return invalid;
  const h = period ? +hour % 12 + (period === "오후" ? 12 : 0) : +hour;
  return { date, time: pad(h) + ":" + pad(minutes) };
}

export function projectPromotion(b: Brand, s: Studio, today: string) {
  return promotion(b.features, s.featuresDate ?? b.createdDate ?? today);
}

export const deadline = (event: Promotion) => event.date + "T" + event.time;
export const beforeEvent = (slot: Slot, event: Promotion) =>
  !!event.date && slot.date + "T" + slot.time < deadline(event);
export function eventLabel(event: Promotion) {
  return event.time === "00:00" ? event.date + " 전날까지" : event.date + " " + event.time + " 전까지";
}

export function matchesEvent(text: string, event: Promotion) {
  const actual = promotion("행사 " + text, event.date);
  return actual && deadline(actual) === deadline(event);
}

export function promotionIssue(p: Post, now: number, immediately = false) {
  if (p.eventReview) return "원문의 행사 일정이 바뀌었습니다. 새 일정에 맞춰 다시 만들거나 직접 수정해 주세요.";
  const event = p.event ?? promotion(p.source, p.date);
  if (event?.date && !matchesEvent(p.text, event)) return "본문의 날짜와 시간을 행사 원문에 맞춰 주세요. 일정이 바뀌었다면 원문부터 수정해 주세요.";
  if (!event) return "";
  if (!event.date) return "행사 날짜를 하나만 적어 주세요. 연도와 월, 일을 확인해 주세요.";
  if (kst(now) >= deadline(event)) return "모집 기간이 지났습니다. 행사 일정을 확인해 주세요.";
  if (!immediately && !beforeEvent(p, event)) return eventLabel(event) + " 게시할 시간을 선택해 주세요.";
  return "";
}

// 행사 원문을 바꿔도 사람이 쓴 본문과 사진, 이미 게시한 글은 덮어쓰지 않는다.
export function changeEventSource(s: Studio, previous: string, updated: string, anchor: string, noteId?: string) {
  const next = promotion(updated, anchor);
  let count = 0;
  for (const p of s.posts) {
    if (p.source !== previous || ((p.event || p.noteId) && p.noteId !== noteId)) continue;
    if (!["초안", "예약", "직접 하기", "실패", "제외"].includes(p.status)) continue;
    const old = p.event ?? promotion(previous, p.date);
    if (!old) continue;
    p.source = updated;
    p.event = next;
    p.noteId = noteId;
    if (next && deadline(old) === deadline(next)) continue;
    p.eventReview = true;
    if (p.status === "예약" || p.status === "직접 하기") {
      p.status = "초안";
      clearDelivery(p);
    }
    if (p.status !== "제외") count++;
  }
  return count;
}

export function eventCopy(source: string, channel: Slot["channel"], used: Set<string>, tone: string, rewriting: boolean) {
  const lines = source.trim().split(/(?<=[.!?。！？])\s+|\n+/).map((v) => v.trim()).filter(Boolean);
  const facts = lines.map((line) => line
    .replace(/(?:을|를)\s*(?:알리|홍보하|소개하)고 싶(?:어요|습니다)[.!]?$/, "에 초대합니다.")
    .replace(/(?:이번|다음)\s*(?:주\s*)?[월화수목금토일]요일\s*(?=\d{1,2}월)/g, "")
    .replace(/^(.+?)에게\s+(?=\d{1,4}(?:년|월).+초대합니다)/, "$1 여러분, ")
    .trim());
  const when = facts.findIndex((line) => /\d월|\d{4}[-./]|\d\/\d/.test(line));
  if (when > 0) facts.unshift(...facts.splice(when, 1));
  const call = facts.findIndex((line) => /신청|댓글|참여하려면|접수/.test(line));
  if (call > 0) facts.push(...facts.splice(call, 1));
  const [first, ...rest] = facts;
  // 자기소개는 안내 중간에 끼우지 않고 주최자 이름으로 따로 둔다.
  const host = when > 0 && /입니다[.!]?$/.test(rest[0]) ? rest.shift()!.replace(/입니다[.!]?$/, "") : "";
  const signature = host ? "— " + host : "";
  const conditions = rest.filter((v) => /준비|가져|무료|참가비|정원|선착순/.test(v));
  const details = rest.filter((v) => !conditions.includes(v));
  const paragraphs = (...parts: string[]) => parts.filter(Boolean).join("\n\n");
  const invitation = paragraphs(first, rest.join(" "), signature);
  const practical = paragraphs(conditions.join(" "), first, details.join("\n"), signature);
  const plain = [first, ...rest, signature].filter(Boolean).join(" ");
  const choices = channel === "인스타그램"
    ? [paragraphs(host, first, rest.map((v) => "· " + v).join("\n"))]
    : [invitation, ...(conditions.length ? [practical] : [])];
  if (rewriting) {
    if (/짧|간단|간결/.test(tone)) choices.unshift(plain);
    choices.push(paragraphs("참여 안내", facts.join("\n")), paragraphs("함께하실 분을 찾습니다.", plain));
  }
  return choices.find((v) => !used.has(v)) ?? "";
}

export function noteAnchor(note: { at: string; updated?: string }) {
  return dateOf(note.updated ?? note.at);
}
