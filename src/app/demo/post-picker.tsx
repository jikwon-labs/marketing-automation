"use client";

import { Check, ImagePlus, LoaderCircle, RefreshCw, Undo2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { primaryButton, quietButton } from "../styles";
import { ChannelName } from "./channel";
import { dayLabel, timeLabel, type Batch } from "./data";
import { issuesOf, PostEditor, PostPicture, type Draft } from "./post-editor";
import { remadePost, useDemo, type DemoPost, type PostChange } from "./store";

/** 글을 하나씩 펼쳐 승인하거나 버린다. 하나를 정하면 다음 글이 펼쳐진다. cards 는 모두 펼쳐 카드로 늘어놓는다. */
export function PostPicker({ batch, editing = false, cards = false }: { batch: Batch; editing?: boolean; cards?: boolean }) {
  const { demo, drafts, changePost, remake, set } = useDemo();
  const router = useRouter();
  const posts = drafts(batch);
  const statusOf = (id: string) => demo.changes[id]?.status;
  const [openId, setOpenId] = useState<string | undefined>(() => (editing ? posts[0] : posts.find((post) => !statusOf(post.id)))?.id);
  const [editingId, setEditingId] = useState(editing ? posts[0].id : undefined);
  const [remakingAll, setRemakingAll] = useState(false);
  const waiting = posts.filter((post) => !statusOf(post.id));
  const approved = posts.filter((post) => statusOf(post.id) === "approved").length;

  const decide = (id: string, status: "approved" | "dropped", reason?: string) => {
    changePost(id, { status, reason });
    setEditingId(undefined);
    setOpenId(posts.find((other) => other.id !== id && !statusOf(other.id))?.id);
  };

  return (
    <>
      <ul className={cards ? "mt-5 grid gap-3 sm:grid-cols-2" : "mt-5 space-y-1"}>
        {posts.map((post) => {
          const status = statusOf(post.id);
          const open = cards || openId === post.id;
          const isEditing = editingId === post.id;
          const content = isEditing ? (
            <EditPost
              post={post}
              onSave={(change) => {
                if (change) changePost(post.id, change);
                setEditingId(undefined);
              }}
            />
          ) : (
            <ReadPost
              post={post}
              status={cards ? status : undefined}
              onEdit={() => setEditingId(post.id)}
              onApprove={() => decide(post.id, "approved")}
              onDrop={(reason) => decide(post.id, "dropped", reason)}
              reason={demo.changes[post.id]?.reason}
              onUndo={() => changePost(post.id, { status: undefined, reason: undefined })}
            />
          );
          if (cards) {
            return (
              <li
                key={post.id}
                aria-label={post.approach}
                className={`flex flex-col rounded-xl border bg-raised p-4 sm:last:odd:col-span-full ${isEditing ? "sm:col-span-full" : ""} ${status === "approved" ? "border-ok/60" : "border-line-strong"} ${status === "dropped" ? "opacity-60" : ""}`}
              >
                <p className="mb-2 flex items-center gap-2 font-medium text-ink">
                  {post.approach}
                  {post.isNew && <span className="ml-auto text-focus">새로운 유형</span>}
                </p>
                {content}
              </li>
            );
          }
          return (
            <li key={post.id} className={open ? "rounded-xl border border-line-strong bg-raised shadow-box" : ""}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => {
                  setOpenId(open ? undefined : post.id);
                  setEditingId(undefined);
                }}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-4 text-left hover:bg-hover"
              >
                <span className={`shrink-0 font-medium ${status === "dropped" ? "text-muted line-through" : "text-ink"}`}>{post.approach}</span>
                {!open && <span className="min-w-0 truncate text-muted">{post.text.split("\n")[0]}</span>}
                <span className="ml-auto flex shrink-0 items-center gap-1.5 text-muted">
                  {post.isNew && <span className="text-focus">새로운 유형</span>}
                  {status === "approved" ? (
                    <>
                      <Check aria-hidden className="size-4 text-ok" />
                      승인
                    </>
                  ) : status === "dropped" ? (
                    <>
                      <X aria-hidden className="size-4" />
                      제외됨
                    </>
                  ) : (
                    <ChannelName channel={post.channel} />
                  )}
                </span>
              </button>
              {open && (
                <div className="px-4 pb-4">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
      {remakingAll && waiting.length > 1 && (
        <RemakeForm
          submit={`초안 ${waiting.length}개 다시 만들기`}
          onCancel={() => setRemakingAll(false)}
          onRemake={(tone) => {
            setRemakingAll(false);
            setEditingId(undefined);
            remake(waiting, tone);
          }}
        />
      )}
      <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
        {waiting.length > 1 && !remakingAll && (
          <button
            type="button"
            disabled={waiting.some((post) => demo.changes[post.id]?.remaking)}
            onClick={() => setRemakingAll(true)}
            className={`${quietButton} mr-auto gap-1.5 disabled:opacity-60`}
          >
            <RefreshCw aria-hidden className="size-4" />
            남은 초안 {waiting.length}개 모두 다시 만들기
          </button>
        )}
        <button
          type="button"
          disabled={approved === 0}
          onClick={() => {
            set({ batch });
            router.push(batch === "first" ? "/demo/accounts" : "/demo/schedule");
          }}
          className={primaryButton}
        >
          {approved === 0 ? "콘텐츠를 승인해 주세요" : `콘텐츠 ${approved}개 예약하기`}
        </button>
      </div>
    </>
  );
}

function EditPost({ post, onSave }: { post: DemoPost; onSave: (change?: PostChange) => void }) {
  const [draft, setDraft] = useState<Draft>({ channel: post.channel, text: post.text, image: post.image });
  return (
    <>
      <PostEditor draft={draft} onChange={setDraft} revised={post.revised} />
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={() => onSave()} className={quietButton}>
          취소
        </button>
        <button type="button" disabled={!draft.text.trim()} onClick={() => onSave({ text: draft.text, image: draft.image })} className={primaryButton}>
          저장
        </button>
      </div>
    </>
  );
}

const REASONS = ["너무 광고처럼 읽혀요", "말투가 안 맞아요", "사실과 달라요", "비슷한 글이 있어요"];

/** 사유를 적어야 제외된다. */
function DropForm({ onCancel, onDrop }: { onCancel: () => void; onDrop: (reason: string) => void }) {
  return <NoteForm label="제외 사유" placeholder="어떤 점이 아쉬웠나요? 다음 콘텐츠에 반영할게요." choices={REASONS} submit="제외하기" required onCancel={onCancel} onSubmit={onDrop} />;
}

const TONES = ["더 친근하게", "더 짧고 담백하게", "유머 있게", "경험담처럼"];

/** 느낌은 적지 않아도 된다. 비우면 다른 이야기로만 바꾼다. */
function RemakeForm({ tone, submit = "다시 만들기", onCancel, onRemake }: { tone?: string; submit?: string; onCancel: () => void; onRemake: (tone?: string) => void }) {
  return (
    <NoteForm
      label="어떤 느낌으로 바꿀까요?"
      placeholder="비워 두면 다른 내용으로 다시 만들어요."
      choices={TONES}
      initial={tone}
      submit={submit}
      onCancel={onCancel}
      onSubmit={(text) => onRemake(text || undefined)}
    />
  );
}

type NoteProps = { label: string; placeholder: string; choices: string[]; initial?: string; submit: string; required?: boolean; onCancel: () => void; onSubmit: (text: string) => void };

/** 짧은 글을 적는 칸. 자주 쓰는 말은 눌러서 채우고 고쳐 쓸 수 있다. */
function NoteForm({ label, placeholder, choices, initial = "", submit, required = false, onCancel, onSubmit }: NoteProps) {
  const [note, setNote] = useState(initial);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (note.trim() || !required) onSubmit(note.trim());
      }}
      className="mt-4 border-t border-line pt-3"
    >
      <label className="block font-medium text-ink">
        {label}
        <textarea
          autoFocus
          required={required}
          maxLength={200}
          rows={2}
          value={note}
          placeholder={placeholder}
          onChange={(event) => setNote(event.target.value)}
          className="mt-1.5 block w-full resize-none rounded-lg border border-line-strong bg-page px-3 py-2 text-base font-normal text-ink outline-none focus:border-focus sm:text-sm"
        />
      </label>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {choices.map((text) => (
          <button key={text} type="button" onClick={() => setNote(text)} className={`${quietButton} font-normal`}>
            {text}
          </button>
        ))}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={quietButton}>
          취소
        </button>
        <button type="submit" disabled={required && !note.trim()} className={primaryButton}>
          {submit}
        </button>
      </div>
    </form>
  );
}

type ReadProps = { post: DemoPost; status?: PostChange["status"]; onEdit: () => void; onApprove: () => void; onDrop: (reason: string) => void; reason?: string; onUndo: () => void };

function ReadPost({ post: current, status, onEdit, onApprove, onDrop, reason, onUndo }: ReadProps) {
  const { demo, changePost, remake } = useDemo();
  const change = demo.changes[current.id] ?? {};
  const { remaking } = change;
  const post = remaking ? remadePost(current, remaking.text) : current;
  const previous = remaking ? current.text : change.previous;
  const tone = remaking ? remaking.tone : change.tone;
  const avoided = post.avoids && demo.changes[post.avoids]?.reason;
  const needsPhoto = post.channel === "인스타그램" && !post.image;
  const [form, setForm] = useState<"drop" | "remake">();
  const [issue] = needsPhoto ? [] : issuesOf(post);
  return (
    <div className="relative flex flex-1 flex-col">
      {remaking && (
        <p role="status" className="absolute inset-0 flex items-center justify-center gap-2">
          <LoaderCircle aria-hidden className="size-4 text-muted motion-safe:animate-spin" />
          초안을 다시 만들고 있어요
        </p>
      )}
      {/* 결과가 표시될 자리의 크기를 먼저 잡아 완료 순간에 다음 초안이 밀리지 않게 한다. */}
      <div inert={Boolean(remaking)} aria-hidden={remaking ? true : undefined} className={`flex flex-1 flex-col ${remaking ? "invisible" : ""}`}>
        <p className="text-base leading-relaxed whitespace-pre-line text-ink">{post.text}</p>
        {post.image && (
          <div className="mt-3">
            <PostPicture image={post.image} text={post.text} />
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-x-2 text-muted">
          <ChannelName channel={post.channel} />
          {dayLabel(post.date)} {timeLabel(post.time)}
          {!status && !form && (
            <span className="ml-auto flex">
              {previous !== undefined && (
                <button type="button" onClick={() => changePost(post.id, { text: previous, previous: undefined, tone: undefined })} className={`${quietButton} gap-1.5 border-transparent px-2 text-muted`}>
                  <Undo2 aria-hidden className="size-4" />
                  이전 초안
                </button>
              )}
              <button type="button" onClick={() => setForm("remake")} className={`${quietButton} gap-1.5 border-transparent px-2`}>
                <RefreshCw aria-hidden className="size-4" />
                다시 만들기
              </button>
            </span>
          )}
        </div>
        {(post.source || post.basis || tone || avoided) && (
          <dl className="mt-3 space-y-1 border-t border-line pt-3">
            {post.source && (
              <div className="flex gap-2">
                <dt className="shrink-0 text-muted">사용한 재료</dt>
                <dd>{post.source}</dd>
              </div>
            )}
            {post.basis && (
              <div className="flex gap-2">
                <dt className="shrink-0 text-muted">만든 이유</dt>
                <dd>{post.basis}</dd>
              </div>
            )}
            {tone && (
              <div className="flex gap-2">
                <dt className="shrink-0 text-muted">요청한 느낌</dt>
                <dd>{tone}</dd>
              </div>
            )}
            {avoided && (
              <div className="flex gap-2">
                <dt className="shrink-0 text-muted">반영한 제외 사유</dt>
                <dd>{avoided}</dd>
              </div>
            )}
          </dl>
        )}
        {issue && <p className="mt-2 text-warn">{issue.message}</p>}
        {reason && <p className="mt-2"><span className="text-muted">제외 사유</span> {reason}</p>}
        {form === "drop" && !status && <DropForm onCancel={() => setForm(undefined)} onDrop={onDrop} />}
        {form === "remake" && !status && (
          <RemakeForm
            tone={tone}
            onCancel={() => setForm(undefined)}
            onRemake={(next) => {
              setForm(undefined);
              remake([post], next);
            }}
          />
        )}
        {status && (
          <div className="mt-auto flex min-h-9 items-center gap-1.5 pt-4 text-ink">
            {status === "approved" ? <Check aria-hidden className="size-4 text-ok" /> : <X aria-hidden className="size-4" />}
            {status === "approved" ? "승인" : "제외됨"}
            <button
              type="button"
              onClick={() => {
                setForm(undefined);
                onUndo();
              }}
              className={`${quietButton} ml-auto`}>
              {status === "approved" ? "승인 취소" : "다시 포함하기"}
            </button>
          </div>
        )}
        <div className={`mt-auto flex gap-2 pt-4 ${status || form ? "hidden" : ""}`}>
          <button type="button" onClick={() => setForm("drop")} className={`${quietButton} mr-auto`}>
            제외하기
          </button>
          {needsPhoto ? (
            <button type="button" onClick={onEdit} className={`${primaryButton} gap-1.5`}>
              <ImagePlus aria-hidden className="size-4" />
              이미지 추가
            </button>
          ) : (
            <>
              <button type="button" onClick={onEdit} className={quietButton}>
                수정하기
              </button>
              <button type="button" disabled={Boolean(issue)} onClick={onApprove} className={primaryButton}>
                승인
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
