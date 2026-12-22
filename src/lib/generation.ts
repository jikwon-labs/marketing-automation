import "server-only";
import { isDeepStrictEqual as equal } from "node:util";
import { sameSlot } from "./slot";
import { access, db, save, studio } from "./db";
import { advise, ensure, generate, InputError, note, remake } from "./planner";
import { eventLabel, noteAnchor, projectPromotion, promotion } from "./promotion";
import { dateOf, notify, type Content, type Post, type Studio } from "./studio";

import { aiRequest, chargeAI, generationActions } from "./quota";
export { generationActions } from "./quota";
type Request = {
  id: string;
  version: number;
  user: string;
  op: string;
  key: string;
  text: string;
  reason: string;
  channel: Content["channel"];
};

function writingSource(p: Post) {
  const { status, channel, text, source, kind, reason, image, images, video, ai, alt } = p;
  return { status, channel, text, source, kind, reason, image, images, video, ai, alt };
}

export async function runGeneration({ id, version, user, op, key, text, reason, channel }: Request) {
  ensure(generationActions.includes(op));
  const conflict = "프로젝트 내용이 바뀌었습니다. 바뀐 내용을 확인한 뒤 다시 시도해 주세요.";
  const { b, s, request, ai } = await db().begin(async (sql) => {
    const b = await access(sql, id, user, true);
    ensure(b && (op !== "시작" || b.owner), "이 프로젝트에서 해당 작업을 할 권한이 없습니다.");
    const { s, version: current } = await studio(sql, id);
    ensure(current === version, conflict);
    const request = await chargeAI(sql, id, user, op, key);
    return { b, s, request, ai: await aiRequest(sql, id, user, op) };
  });

  // 외부 응답을 기다리는 동안 다른 사용자의 저장과 예약 게시가 진행될 수 있다.
  let next = "",
    message = "저장했습니다.";
  let apply: (latest: Studio) => void;
  const post = s.posts.find((p) => p.id === key);
  if (op === "질문") {
    ensure(text && text.length <= 500);
    const answer = note(user, text, await advise(b, s, text, ai));
    apply = (latest) => {
      latest.advice.unshift(answer);
      notify(latest, "조언", "답변을 확인해 주세요.", "advice");
    };
  } else if (op === "다시 만들기" || op === "모두 다시 만들기") {
    const targets = s.posts.filter((p) => p.status === "초안" && (op === "모두 다시 만들기" || p.id === key));
    ensure(targets.length, "이미 처리한 초안입니다.");
    const before = structuredClone(targets);
    const { count, partial } = await remake(b, s, targets, reason, ai);
    if (partial) message = count + "개를 다시 만들었습니다. " + partial;
    apply = (latest) => {
      for (const [index, updated] of targets.slice(0, count).entries()) {
        const target = latest.posts.find((p) => p.id === updated.id);
        ensure(target && equal(target, before[index]), conflict);
        ensure(!latest.posts.some((p) => p.id !== updated.id && p.text === updated.text), conflict);
        Object.assign(target, updated);
      }
    };
  } else {
    const original = op === "다시 쓰기" ? post : undefined;
    if (op === "다시 쓰기") ensure(original && ["제외", "게시됨"].includes(original.status));
    const material =
      op === "소재로 만들기"
        ? s.notes.find((n) => n.id === key)
        : op === "검색어로 만들기"
          ? note(user, "검색 질문", text + "\n" + b.features)
          : undefined;
    if (op === "소재로 만들기") ensure(material);
    let partial = "";
    const made = await generate(b, { ...s, posts: [...s.posts] }, user, {
      material, original, channel, onPartial: (reason) => { partial = reason; },
    }, ai);
    const event = material ? promotion(material.text, noteAnchor(material)) :
      original ? original.event ?? promotion(original.source, original.date) : projectPromotion(b, s, dateOf());
    if (!made.length && event && op !== "시작")
      throw new InputError(event.date ? eventLabel(event) + " 남은 게시 시간이나 새 문안이 없습니다. 초안과 게시 주기를 확인해 주세요."
        : "원문에 행사 날짜를 하나만 적어 주세요. 연도와 월, 일을 확인해 주세요.");
    if (op !== "시작")
      ensure(made.length, "게시할 시간이 비어 있지 않거나 새 초안을 만들 소재가 부족합니다. 게시 주기와 소재함을 확인해 주세요.");
    apply = (latest) => {
      if (original) {
        const current = latest.posts.find((p) => p.id === key);
        ensure(current && equal(writingSource(current), writingSource(original)), conflict);
      }
      if (op === "소재로 만들기")
        ensure(
          equal(
            latest.notes.find((n) => n.id === key),
            material,
          ),
          conflict,
        );
      if (!original && !material)
        ensure(equal(latest.cadence, s.cadence) && latest.start === s.start && equal(latest.notes, s.notes), conflict);
      if (op === "시작") {
        ensure(latest.setup === s.setup, conflict);
        latest.setup = 0;
      }
      for (const draft of made) {
        ensure(!latest.posts.some((p) => p.text === draft.text || p.history.includes(draft.text)), conflict);
        const newClash = latest.posts.some(
          (p) =>
            p.status !== "제외" &&
            sameSlot(p, draft) &&
            !s.posts.some((q) => q.id === p.id && q.status !== "제외" && sameSlot(q, draft)),
        );
        ensure(!newClash, conflict);
      }
      latest.posts.unshift(...made);
      if (made.length) notify(latest, "초안", "새 초안 " + made.length + "개를 검토해 주세요.", "drafts");
    };
    next = "drafts";
    message = made.length ? (made.length + "개를 만들었습니다. " + partial).trim() :
      "초안을 만들지 못했습니다. 일정과 소재를 확인해 주세요.";
  }

  await db().begin(async (sql) => {
    const current = await access(sql, id, user, true);
    ensure(current && (op !== "시작" || current.owner), "이 프로젝트에서 해당 작업을 할 권한이 없습니다.");
    const { s: latest } = await studio(sql, id);
    ensure(
      equal(b, current) &&
        latest.banned === s.banned &&
        equal(latest.memory, s.memory) &&
        equal(latest.strategies[0], s.strategies[0]),
      conflict,
    );
    apply(latest);
    await save(sql, id, latest);
    await sql`update private.activity set action=${op} where id=${request} and brand=${id}`;
  });
  return { next, message };
}
