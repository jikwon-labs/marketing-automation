"use client";

import { Check, Copy } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ProjectForm } from "../(app)/projects/new/project-form";
import { primaryButton, quietButton } from "../styles";
import { AccountList } from "./accounts";
import { demoCreateProject, demoStart } from "./actions";
import type { Notes } from "./data";
import { EmailList, field } from "./email-list";
import { useDemo } from "./store";

const textLink = "inline-flex min-h-11 items-center rounded-lg px-1 text-muted hover:text-ink sm:min-h-8";

/** 구글 로그인 버튼. 목업이라 구글로 가지 않고 다음 화면을 바로 연다. */
function GoogleButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="flex min-h-11 items-center justify-center gap-3 rounded-lg bg-white px-4 font-medium text-page transition-colors hover:bg-body">
      <svg aria-hidden viewBox="0 0 48 48" className="size-5">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      {children}
    </Link>
  );
}

function Entry({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 pb-[12vh]">
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}

/** 소속된 팀이 있으면 바로 그 팀으로, 없으면 온보딩으로 간다. */
export function DemoLogin() {
  return (
    <Entry>
      <h1 className="mb-5 text-xl font-semibold">마케팅 자동화 로그인</h1>
      <GoogleButton href="/demo/calendar">Google로 로그인</GoogleButton>
      <p className="mt-8 border-t border-line pt-3 text-muted">
        목업에서는 팀이 있는 계정으로 로그인됩니다.{" "}
        <Link href="/demo/start" className="inline-block text-body underline underline-offset-4 hover:text-ink">
          처음 가입한 계정으로 보기
        </Link>
      </p>
    </Entry>
  );
}

export function Invited() {
  const { demo, nameOf } = useDemo();
  return (
    <Entry>
      <h1 className="text-xl font-semibold">
        {nameOf()}님이 {demo.project.name} 팀에 초대했습니다
      </h1>
      <p className="mt-1.5 mb-5">참여하면 콘텐츠를 작성하고 캘린더에 등록할 수 있습니다.</p>
      <GoogleButton href="/demo/calendar">Google로 참여하기</GoogleButton>
      <p className="mt-3 text-muted">초대받은 이메일의 Google 계정으로 로그인해 주세요.</p>
    </Entry>
  );
}

const STEPS = ["서비스 소개", "겪은 일", "계정 연결", "팀원 초대"] as const;

/** 아직 프로젝트가 없으므로 왼쪽 메뉴 없이 할 일 하나만 보여 준다. */
function Step({ name, children }: { name: (typeof STEPS)[number]; children: ReactNode }) {
  const now = STEPS.indexOf(name);
  return (
    <main className="mx-auto w-full max-w-[37rem] px-4 pt-6 pb-24 md:pt-16">
      <ol aria-label="시작 단계" className="mb-10 flex gap-2">
        {STEPS.map((step, index) => (
          <li key={step} aria-current={index === now ? "step" : undefined} className={`flex-1 border-t-2 pt-2 ${index <= now ? "border-accent" : "border-line-strong"} ${index === now ? "font-medium text-ink" : "text-muted"}`}>
            {step}
          </li>
        ))}
      </ol>
      {children}
    </main>
  );
}

function StepButtons({ back, children }: { back: string; children: ReactNode }) {
  return (
    <div className="mt-8 flex items-center justify-between">
      <Link href={back} className={textLink}>
        이전
      </Link>
      {children}
    </div>
  );
}

export function StartProject() {
  const { demo } = useDemo();
  return (
    <Step name="서비스 소개">
      <h1 className="mb-5 px-1 text-xl font-semibold">홍보할 서비스를 소개해 주세요</h1>
      <ProjectForm action={demoStart} values={demo.project} button="다음" />
    </Step>
  );
}

const NO_NOTES: Notes = { built: "", used: "" };

/** AI 가 경험담을 지어내지 않게 실제로 있었던 일을 받는다. 비우면 그 유형은 만들지 않는다. */
export function StartNotes() {
  const router = useRouter();
  const { demo, saveNotes } = useDemo();
  const [notes, setNotes] = useState(demo.notes ?? NO_NOTES);
  const filled = Object.values(notes).some((note) => note.trim());
  const box = (key: keyof Notes, label: string, placeholder: string) => (
    <label className="block font-medium text-ink">
      {label}
      <textarea
        rows={3}
        maxLength={1000}
        value={notes[key]}
        placeholder={placeholder}
        onChange={(event) => setNotes({ ...notes, [key]: event.target.value })}
        className={`${field} mt-1.5 field-sizing-content block min-h-24 resize-none leading-relaxed font-normal`}
      />
    </label>
  );
  return (
    <Step name="겪은 일">
      <h1 className="px-1 text-xl font-semibold">실제로 있었던 일을 알려 주세요</h1>
      <p className="mt-1.5 mb-5 px-1">적어 주신 일만 콘텐츠에 씁니다. 비워 두면 서비스 소개로 쓸 수 있는 초안만 만들어요.</p>
      <div className="space-y-5">
        {box("built", "만들면서 겪은 일", "예: 할인 영수증이 자꾸 틀리게 읽혀서 고치는 데 2주가 걸렸어요.")}
        {box("used", "사용자 반응이나 사용 사례", "예: 일요일마다 일주일 치 영수증을 몰아서 정리한다는 분이 있어요.")}
      </div>
      <StepButtons back="/demo/start">
        <button
          type="button"
          onClick={() => {
            saveNotes(notes);
            router.push("/demo/connect");
          }}
          className={filled ? primaryButton : quietButton}
        >
          {filled ? "다음" : "건너뛰기"}
        </button>
      </StepButtons>
    </Step>
  );
}

/** 두 번째 프로젝트부터는 소개만 받는다. 겪은 일은 소재함에서 더한다. */
export function NewProject() {
  const { demo, saveNotes } = useDemo();
  return (
    <ProjectForm
      values={demo.project}
      action={(state, formData) => {
        saveNotes(NO_NOTES);
        return demoCreateProject(state, formData);
      }}
    />
  );
}

export function StartAccounts() {
  const { demo } = useDemo();
  const connected = Object.values(demo.accounts).some(Boolean);
  return (
    <Step name="계정 연결">
      <h1 className="px-1 text-xl font-semibold">게시할 SNS 계정을 연결해 주세요</h1>
      <p className="mt-1.5 mb-5 px-1">나중에 연결해도 초안은 먼저 만들 수 있습니다.</p>
      <AccountList />
      <StepButtons back="/demo/experience">
        <Link href="/demo/invite" className={connected ? primaryButton : quietButton}>
          {connected ? "다음" : "나중에 연결하기"}
        </Link>
      </StepButtons>
    </Step>
  );
}

export function StartTeam() {
  const router = useRouter();
  const { set } = useDemo();
  const [emails, setEmails] = useState<string[]>([]);
  return (
    <Step name="팀원 초대">
      <h1 className="px-1 text-xl font-semibold">함께할 팀원을 초대해 주세요</h1>
      <p className="mt-1.5 mb-5 px-1">혼자 쓴다면 건너뛰어도 됩니다.</p>
      <EmailList label="팀원 이메일" button="추가" emails={emails} onChange={setEmails} />
      {emails.length > 0 && <InviteLink />}
      <StepButtons back="/demo/connect">
        <button
          type="button"
          onClick={() => {
            if (emails.length > 0) set({ members: emails });
            router.push("/demo/making");
          }}
          className={emails.length > 0 ? primaryButton : quietButton}
        >
          {emails.length > 0 ? "초안 만들기" : "건너뛰고 초안 만들기"}
        </button>
      </StepButtons>
    </Step>
  );
}

const INVITE_URL = "https://example.com/invite/receipt";

/** 메일은 보내지 않는다. 링크를 직접 전하고, 등록한 이메일만 들어올 수 있다. */
export function InviteLink() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-5">
      <div className="flex items-center gap-2 rounded-lg border border-line-strong bg-raised p-1.5 pl-3">
        <span className="min-w-0 flex-1 truncate text-ink">{INVITE_URL}</span>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(INVITE_URL);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
          className={`${quietButton} gap-1.5`}
        >
          {copied ? <Check aria-hidden className="size-4 text-ok" /> : <Copy aria-hidden className="size-4" />}
          {copied ? "복사됨" : "초대 링크 복사"}
        </button>
      </div>
      <p className="mt-2 text-muted">링크를 팀원에게 보내 주세요. 추가한 이메일의 Google 계정만 참여할 수 있습니다.</p>
    </div>
  );
}
