import "server-only";
import { isDeepStrictEqual as equal } from "node:util";
import { sameSlot } from "./slot";
import { access, db, save, studio } from "./db";
import { advise, ensure, generate, note, remake } from "./planner";
import { notify, type Content, type Post, type Studio } from "./studio";

export const generationActions = [
  "시작",
  "일주일 초안",
  "소재로 만들기",
  "다시 쓰기",
  "검색어로 만들기",
  "다시 만들기",
  "모두 다시 만들기",
  "질문",
];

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
  const { status, channel, text, source, kind, reason, image, ai, alt } = p;
  return { status, channel, text, source, kind, reason, image, ai, alt };
}

export async function runGeneration({ id, version, user, op, key, text, reason, channel }: Request) {
  ensure(generationActions.includes(op));
  const conflict = "프로젝트 내용이 바뀌었습니다. 바뀐 내용을 확인한 뒤 다시 시도해 주세요.";
  const { b, s, request } = await db().begin(async (sql) => {
    const b = await access(sql, id, user, true);
    ensure(b && (op !== "시작" || b.owner), "이 프로젝트에서 해당 작업을 할 권한이 없습니다.");
    const { s, version: current } = await studio(sql, id);
    ensure(current === version, conflict);
    const [usage] = await sql`select count(*)::int as n from private.activity
      where brand=${id} and at>now()-interval '1 hour' and action=any(${sql.array([...generationActions, "생성 요청"])})`;
    ensure(usage.n < 30, "프로젝트당 한 시간에 30회까지 생성할 수 있습니다.");
    const [request] = await sql`insert into private.activity (brand,person,action,detail)
      values(${id},${user},'생성 요청',${JSON.stringify({ op, key })}::text::jsonb) returning id`;
    return { b, s, request: request.id };
  });

  // 외부 응답을 기다리는 동안 다른 사용자의 저장과 예약 게시가 진행될 수 있다.
  let next = "",
    message = "저장했습니다.";
  let apply: (latest: Studio) => void;
  const post = s.posts.find((p) => p.id === key);
  if (op === "질문") {
    ensure(text && text.length <= 500);
    const answer = note(user, text, await advise(b, s, text));
    apply = (latest) => {
      latest.advice.unshift(answer);
      notify(latest, "조언", "답변을 확인해 주세요.", "advice");
    };
  } else if (op === "다시 만들기" || op === "모두 다시 만들기") {
    const targets = s.posts.filter((p) => p.status === "초안" && (op === "모두 다시 만들기" || p.id === key));
    ensure(targets.length, "이미 처리한 초안입니다.");
    const before = structuredClone(targets);
    await remake(b, s, targets, reason);
    apply = (latest) => {
      for (const [index, updated] of targets.entries()) {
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
    const made = await generate(b, { ...s, posts: [...s.posts] }, user, { material, original, channel });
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
    message = made.length + "개를 만들었습니다.";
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
