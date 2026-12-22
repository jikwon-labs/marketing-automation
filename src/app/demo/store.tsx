"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_CADENCE, type Cadence } from "@/lib/cadence";
import type { Channel } from "@/lib/post-check";
import { findLink } from "@/lib/project-input";
import { sameSlot, type Slot } from "@/lib/slot";
import { APPROACH_OF, DEMO_PROJECT, EXCLUDED, firstPosts, LIBRARY, MATERIALS, MEMBER_NAMES, MEMORIES, OTHER_DRAFTS, PLAIN_DRAFTS, POSTS, SEARCHES, TEAM_POST, type Batch, type Material, type Memory, type Notes, type Post } from "./data";

export type PostImage = { kind: "file"; url: string } | { kind: "card"; look: "다크" | "라이트" | "컬러" };
export type PostChange = {
  status?: "approved" | "dropped" | "canceled";
  /** 제외한 이유. */
  reason?: string;
  text?: string;
  /** 다시 만드는 중. */
  remaking?: { text: string; tone?: string };
  /** 다시 만들기 전의 글. 있으면 되돌릴 수 있다. */
  previous?: string;
  /** 다시 만들 때 적은 느낌. */
  tone?: string;
  image?: PostImage;
  date?: string;
  time?: string;
};
export type DemoPost = Post;

/** 다시 만든 글은 그에 맞게 만든 이유와 수정 예시도 바꾼다. */
export function remadePost(post: DemoPost, text: string): DemoPost {
  return { ...post, text, basis: "이전 초안과 다른 이야기로 다시 만들었어요.", revised: text.split("\n")[0] };
}
/** 직접 작성하다가 아직 예약하지 않은 글. */
export type Writing = Slot & { text: string; image?: PostImage };
type Demo = {
  /** 온보딩에서 적은 재료. 없으면 재료를 모두 적은 예시를 보여 준다. */
  notes?: Notes;
  changes: Record<string, PostChange>;
  own: DemoPost[];
  writing?: Writing;
  /** 내가 쓰던 시간에 팀원이 예약한 콘텐츠. 알림에 쓴다. */
  clashId?: string;
  materials: Material[];
  memories: Memory[];
  /** 소재로 만든 초안. */
  made: DemoPost[];
  accounts: Partial<Record<Channel, boolean>>;
  /** 구글 데이터 연결. */
  google: { ga4: boolean; gsc: boolean };
  searchDrafts: Record<string, "making" | "done">;
  /** 제외한 콘텐츠를 사유에 맞춰 다시 쓰는 상태. */
  rewrites: Record<string, "making" | "done">;
  batch: Batch;
  project: { name: string; features: string; mood: string; image?: string };
  /** displayName 을 비우면 name 을 보여 준다. */
  account: { name: string; displayName: string; email: string };
  members: string[];
  cadence: Cadence;
  /** 활동을 보고 있는 팀원. */
  member?: string;
  /** 결과 메일은 켠 사람만 받는다. */
  emailOn: boolean;
  emails: string[];
  /** 마지막으로 AI 에게 한 질문. */
  question?: { id: number; text: string; answered: boolean };
  readIds: string[];
};

export const SAMPLE_QUESTION = "클릭에 비해 가입이 적어요. 뭘 바꿔야 할까요?";
const ANSWER_MS = 4000;
const DRAFT_MS = 1500;
const BOOKING_MS = 4000;

const start: Demo = {
  changes: Object.fromEntries(EXCLUDED.map(({ id, reason }) => [id, { status: "dropped", reason }])),
  own: [],
  materials: MATERIALS,
  memories: MEMORIES,
  made: [],
  accounts: {},
  google: { ga4: true, gsc: true },
  searchDrafts: {},
  rewrites: {},
  batch: "first",
  project: DEMO_PROJECT,
  account: { name: "김하늘", displayName: "하늘", email: "me@example.com" },
  members: ["teammate@example.com"],
  cadence: DEFAULT_CADENCE,
  emailOn: false,
  emails: ["me@example.com"],
  question: { id: 0, text: SAMPLE_QUESTION, answered: true },
  readIds: ["search", "reference", "direction"],
};

const DemoContext = createContext<{ demo: Demo; update: (change: (demo: Demo) => Demo) => void } | null>(null);

/** 목업에서 누른 결과를 화면 사이에 이어 준다. 저장하지 않으므로 새로고침하면 처음으로 돌아간다. */
export function DemoProvider({ children }: { children: ReactNode }) {
  const [demo, update] = useState<Demo>(start);
  return <DemoContext value={{ demo, update }}>{children}</DemoContext>;
}

/** 예시 글을 쓰는 중에 팀원의 예약이 들어온다. 다른 화면으로 옮겨도 알림으로 받는다. */
export function useTeamBooking(writing?: Writing) {
  const update = useContext(DemoContext)?.update;
  useEffect(() => {
    if (!writing || !update) return;
    update((old) => ({ ...old, writing }));
    setTimeout(() => {
      update((old) => {
        if (old.own.some((post) => post.id === TEAM_POST.id)) return old;
        const mine = [...(old.writing ? [old.writing] : []), ...old.own];
        return { ...old, own: [...old.own, TEAM_POST], clashId: mine.some((slot) => sameSlot(slot, TEAM_POST)) ? TEAM_POST.id : undefined };
      });
    }, BOOKING_MS);
  }, [writing, update]);
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("DemoProvider 안에서만 쓸 수 있습니다.");
  const { demo, update } = value;
  const withChange = (post: DemoPost): DemoPost => {
    const change = demo.changes[post.id] ?? {};
    const { text, date, time } = change;
    // 이야기가 바뀌었으니 만든 이유와 AI 수정 예시도 바꾼다.
    const remade = change.previous !== undefined && text ? remadePost(post, text) : post;
    return { ...remade, text: text ?? post.text, image: "image" in change ? change.image : post.image, date: date ?? post.date, time: time ?? post.time };
  };
  const statusOf = (post: DemoPost) => demo.changes[post.id]?.status;
  const first = firstPosts(demo.notes, findLink(demo.project.features) !== null);
  /** 첫 묶음의 글은 가진 재료에 맞춘 것으로 바꾸고, 재료가 없어 만들지 않은 글은 뺀다. */
  const fit = (posts: DemoPost[]) => posts.flatMap((post) => (POSTS.first.some(({ id }) => id === post.id) ? first.filter(({ id }) => id === post.id) : [post]));
  const drafts = (batch: Batch): DemoPost[] => [...(batch === "first" ? first : POSTS[batch]), ...(batch === "first" ? [...EXCLUDED.filter((post) => statusOf(post) !== "dropped"), ...demo.made] : [])].map(withChange);
  return {
    demo,
    /** 화면에 보일 이름. 기록은 이메일로 남기고, 비어 있으면 나다. 표시 이름을 정하지 않은 팀원은 이메일로 보인다. */
    nameOf: (email?: string) => (!email || email === demo.account.email ? demo.account.displayName || demo.account.name : (MEMBER_NAMES[email] ?? email)),
    /** 검토할 초안. 제외했다가 되살린 예시도 첫 묶음에 다시 넣는다. */
    drafts,
    first,
    /** 재료가 없어 아직 만들지 못한 유형. 소재함에서 만들면 빠진다. */
    missing: POSTS.first.filter(({ approach }) => !drafts("first").some((post) => post.approach === approach)),
    /** 적은 재료를 소재함에도 남긴다. 이미 초안에 쓴 것으로 표시한다. */
    saveNotes: (notes: Notes) => {
      const used = ([["built", "개발 중 겪은 문제"], ["used", "사용자 피드백"]] as const).filter(([key]) => notes[key].trim());
      update((old) => ({ ...old, notes, materials: used.map(([key, kind]) => ({ id: `note-${key}`, kind, text: notes[key].trim(), when: "방금 전", state: "done" })) }));
    },
    excluded: [...first, ...POSTS.next, ...EXCLUDED, ...demo.made].filter((post) => statusOf(post) === "dropped").map(withChange),
    withChange,
    /** 고친 내용을 반영하고 취소한 글을 뺀, 시간순 글 목록. */
    posts: [...fit(LIBRARY), ...[...EXCLUDED, ...demo.made].filter((post) => statusOf(post) === "approved"), ...demo.own]
      .filter((post) => demo.changes[post.id]?.status !== "canceled")
      .map(withChange)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    set: (change: Partial<Demo>) => update((old) => ({ ...old, ...change })),
    changePost: (id: string, change: PostChange) =>
      update((old) => ({ ...old, changes: { ...old.changes, [id]: { ...old.changes[id], ...change } } })),
    addPost: (post: DemoPost) => update((old) => ({ ...old, own: [...old.own, post] })),
    addMaterial: (material: Pick<Material, "kind" | "text" | "image">) =>
      update((old) => ({ ...old, materials: [{ ...material, id: `mine-${Date.now()}`, when: "방금 전" }, ...old.materials] })),
    removeMaterial: (id: string) => update((old) => ({ ...old, materials: old.materials.filter((material) => material.id !== id) })),
    /** 소재로 초안을 하나 만들어 초안 검토에 넣는다. */
    makeDraft: (id: string) => {
      const mark = (state: Material["state"]) => (old: Demo) => ({ ...old, materials: old.materials.map((material) => (material.id === id ? { ...material, state } : material)) });
      update(mark("making"));
      setTimeout(() => {
        update((old) => {
          const material = old.materials.find((other) => other.id === id);
          if (!material) return old;
          const post: DemoPost = {
            id: `made-${id}`,
            approach: APPROACH_OF[material.kind],
            channel: "스레드",
            date: "2026-12-30",
            time: "12:10",
            text: material.draft ?? material.text,
            basis: `소재함의 "${material.kind}" 메모로 만들었어요.`,
            image: material.image ? { kind: "file", url: material.image } : undefined,
          };
          return { ...mark("done")(old), made: [...old.made, post] };
        });
      }, DRAFT_MS);
    },
    /** 마음에 들지 않는 초안을 같은 유형의 다른 이야기로 바꾼다. 다른 초안과 겹치지 않게 고른다. */
    remake: (posts: DemoPost[], tone?: string) => {
      const change = (id: string, next: PostChange) => (old: Demo) => ({ ...old, changes: { ...old.changes, [id]: { ...old.changes[id], ...next } } });
      const used = new Set([...posts.map((post) => post.text), ...Object.values(demo.changes).flatMap((other) => [other.text, other.remaking?.text])]);
      for (const post of posts) {
        if (demo.changes[post.id]?.remaking) continue;
        const plain = demo.notes?.built.trim() === "" && first.some(({ id }) => id === post.id) ? PLAIN_DRAFTS[post.approach] : undefined;
        const texts = plain ?? OTHER_DRAFTS[post.approach] ?? [];
        const from = texts.indexOf(post.text) + 1;
        const text = [...texts.slice(from), ...texts.slice(0, from)].find((other) => !used.has(other));
        if (!text) continue;
        used.add(text);
        update(change(post.id, { remaking: { text, tone } }));
        setTimeout(() => update(change(post.id, { remaking: undefined, previous: post.text, text, tone })), DRAFT_MS);
      }
    },
    /** 검색어 추천으로 초안을 하나 만들어 초안 검토에 넣는다. */
    makeSearchDraft: (id: string) => {
      const search = SEARCHES.find((other) => other.id === id);
      if (!search) return;
      update((old) => ({ ...old, searchDrafts: { ...old.searchDrafts, [id]: "making" } }));
      setTimeout(() => {
        const post: DemoPost = { id: `made-${id}`, approach: search.approach, channel: "스레드", date: "2026-12-30", time: "18:00", text: search.draft, basis: `"${search.query}" 검색이 ${search.before}회에서 ${search.shown}회로 늘었어요.` };
        update((old) => ({ ...old, searchDrafts: { ...old.searchDrafts, [id]: "done" }, made: [...old.made, post] }));
      }, DRAFT_MS);
    },
    /** 제외한 콘텐츠를 사유에 맞춰 다시 써서 초안 검토에 넣는다. 원래 글은 제외한 채로 둔다. */
    rewrite: (old: DemoPost) => {
      const { id, approach, channel, date, time, image, revised } = old;
      if (!revised) return;
      update((demo) => ({ ...demo, rewrites: { ...demo.rewrites, [id]: "making" } }));
      setTimeout(() => {
        const post: DemoPost = { id: `rewrite-${id}`, approach, channel, date, time, image, text: revised, basis: "제외한 콘텐츠를 다시 썼어요.", avoids: id };
        update((demo) => ({ ...demo, rewrites: { ...demo.rewrites, [id]: "done" }, made: [...demo.made, post] }));
      }, DRAFT_MS);
    },
    /** 답변은 잠시 뒤에 온다. 다른 화면으로 옮겨도 알림으로 받는다. */
    ask: (text: string) => {
      const id = (demo.question?.id ?? 0) + 1;
      update((old) => ({ ...old, question: { id, text, answered: false } }));
      setTimeout(() => update((old) => (old.question?.id === id ? { ...old, question: { id, text, answered: true } } : old)), ANSWER_MS);
    },
    connect: (channel: Channel, on: boolean) =>
      update((old) => ({ ...old, accounts: { ...old.accounts, [channel]: on } })),
  };
}
