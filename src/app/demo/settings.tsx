"use client";

import { Check, ChevronDown, Copy, ImagePlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { planOf } from "@/lib/cadence";
import { LIMITS, MOODS } from "@/lib/project-input";
import { primaryButton, quietButton } from "../styles";
import { ProjectTile } from "../(app)/project-tile";
import { AccountList } from "./accounts";
import { CadenceSettings } from "./cadence";
import { DEMO_PROJECT } from "./data";
import { EmailList, field } from "./email-list";
import { InviteLink } from "./onboarding";
import { Segment } from "./segment";
import { useDemo } from "./store";

export type SettingName = "프로젝트" | "게시 주기" | "연결 계정" | "팀원" | "웹사이트 분석" | "프로젝트 삭제";

/** 설정은 한 줄씩 접어 두고, 지금 값만 옆에 보여 준다. 하나를 열 때 다른 줄을 닫으면 누르던 줄이 밀려 다른 곳이 눌리므로 그대로 둔다. */
export function Settings({ open }: { open?: SettingName }) {
  const { demo } = useDemo();
  const weekly = planOf(demo.cadence).total;
  const rows: [SettingName, string, ReactNode][] = [
    ["프로젝트", demo.project.name, <ProjectFields key="project" />],
    ["게시 주기", weekly ? `일주일에 ${weekly}개` : "자동으로 만들지 않음", <CadenceSettings key="cadence" />],
    ["연결 계정", "스레드, 인스타그램", <AccountList key="accounts" connected />],
    ["팀원", `${demo.members.length}명`, <Team key="team" />],
    ["웹사이트 분석", [demo.google.ga4 && "GA4", demo.google.gsc && "Search Console"].filter(Boolean).join(", ") || "연결 안 됨", <SiteData key="tracking" />],
    ["프로젝트 삭제", "", <DeleteProject key="delete" />],
  ];

  return (
    <>
      <h1 className="px-1 text-xl font-semibold">프로젝트 설정</h1>
      <div className="mt-5 divide-y divide-line border-y border-line">
        {rows.map(([name, value, content]) => (
          <details key={name} open={name === open} className="group">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-1 hover:text-ink [&::-webkit-details-marker]:hidden">
              <span className="shrink-0 font-medium text-ink">{name}</span>
              <span className="ml-auto min-w-0 truncate text-muted group-open:invisible">{value}</span>
              <ChevronDown aria-hidden className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-1 pt-1 pb-6">{content}</div>
          </details>
        ))}
      </div>
    </>
  );
}

function ProjectFields() {
  const { demo, set } = useDemo();
  const [project, setProject] = useState(demo.project);
  const [saved, setSaved] = useState(false);
  const edit = (change: Partial<typeof project>) => {
    setProject({ ...project, ...change });
    setSaved(false);
  };
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        set({ project });
        setSaved(true);
      }}
      className="space-y-3"
    >
      <div className="flex flex-wrap items-center gap-3">
        <ProjectTile large id={DEMO_PROJECT.id} name={project.name || " "} image={project.image} />
        <label className={`${quietButton} cursor-pointer gap-1.5 has-focus-visible:outline-2 has-focus-visible:outline-focus`}>
          <ImagePlus aria-hidden className="size-4" />
          프로젝트 이미지 변경
          <input
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) edit({ image: URL.createObjectURL(file) });
            }}
          />
        </label>
        {project.image && (
          <button type="button" onClick={() => edit({ image: undefined })} className={quietButton}>
            기본 이미지로
          </button>
        )}
      </div>
      <input aria-label="프로젝트 이름" required maxLength={LIMITS.name} value={project.name} onChange={(event) => edit({ name: event.target.value })} className={field} />
      <textarea
        aria-label="서비스 소개"
        required
        maxLength={LIMITS.features}
        value={project.features}
        onChange={(event) => edit({ features: event.target.value })}
        className={`${field} field-sizing-content block min-h-24 resize-none leading-relaxed`}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Segment label="콘텐츠 톤" options={MOODS} value={project.mood as (typeof MOODS)[number]} onChange={(mood) => edit({ mood })} />
        <button type="submit" className={`${primaryButton} ml-auto`}>
          저장
        </button>
      </div>
      <p role="status" className="empty:hidden">{saved ? "저장되었습니다. 다음 콘텐츠부터 반영됩니다." : ""}</p>
    </form>
  );
}

function Team() {
  const { demo, nameOf, set } = useDemo();
  return (
    <>
      <EmailList label="팀원 이메일" button="추가" emails={demo.members} nameOf={nameOf} onChange={(members) => set({ members })} />
      {demo.members.length > 0 && <InviteLink />}
      <p className="mt-3 text-muted">팀원은 콘텐츠를 작성·수정하고 캘린더에 등록할 수 있습니다. 계정 연결, 팀원 관리, 프로젝트 삭제는 소유자만 할 수 있어요.</p>
    </>
  );
}

const SNIPPETS = [
  ["웹사이트 전체 페이지에 추가", '<script src="https://example.com/t.js" data-project="receipt"></script>'],
  ["가입 완료 시점에 추가", 'track("signup")'],
] as const;

const SOURCES = [
  ["ga4", "GA4", "게시 후 방문과 가입이 얼마나 늘었는지 봅니다."],
  ["gsc", "Google Search Console", "사람들이 검색하는 말로 콘텐츠를 추천합니다."],
] as const;

/** 방문과 가입은 GA4 로 센다. GA4 를 쓰지 않는 사이트만 우리 코드를 넣는다. */
function SiteData() {
  const { demo, set } = useDemo();
  return (
    <>
      <ul className="divide-y divide-line border-y border-line">
        {SOURCES.map(([key, name, what]) => {
          const on = demo.google[key];
          return (
            <li key={key} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <div className="mr-auto min-w-0">
                <p className="flex items-center gap-2 font-medium text-ink">
                  {name}
                  {on && <span className="font-normal text-ok">연결됨</span>}
                </p>
                <p className="text-muted">{on ? "example.com" : what}</p>
              </div>
              <button type="button" aria-label={`${name} ${on ? "연결 해제" : "연결"}`} onClick={() => set({ google: { ...demo.google, [key]: !on } })} className={on ? quietButton : primaryButton}>
                {on ? "연결 해제" : "Google 계정으로 연결"}
              </button>
            </li>
          );
        })}
      </ul>
      {demo.google.ga4 && (
        <label className="mt-4 flex flex-wrap items-center gap-3">
          가입으로 집계할 GA4 이벤트
          <select defaultValue="sign_up" className={`${field} w-auto`}>
            <option>sign_up</option>
            <option>generate_lead</option>
            <option>purchase</option>
          </select>
        </label>
      )}
      <p className="mt-4 text-muted">Google 데이터는 읽기만 하며 수정하지 않습니다.</p>
      <details className="mt-4">
        <summary className="inline-block cursor-pointer text-muted underline decoration-line-strong underline-offset-4 hover:text-ink">GA4를 쓰지 않는 사이트라면</summary>
        <div className="mt-3">
          <Tracking />
        </div>
      </details>
    </>
  );
}

function Tracking() {
  const [copied, setCopied] = useState<string>();
  const [checked, setChecked] = useState(false);
  return (
    <>
      <p>게시물마다 고유한 링크를 넣어 클릭 수를 집계하고, 아래 코드로 가입까지 이어졌는지 확인합니다.</p>
      {SNIPPETS.map(([name, code]) => (
        <div key={name} className="mt-4">
          <p className="text-muted">{name}</p>
          <div className="mt-1 flex items-center gap-2 rounded-lg border border-line-strong bg-page p-1.5 pl-3">
            <code className="min-w-0 flex-1 overflow-x-auto text-xs whitespace-nowrap text-ink">{code}</code>
            <button
              type="button"
              aria-label={`${name} 복사`}
              onClick={() => {
                void navigator.clipboard?.writeText(code);
                setCopied(name);
              }}
              className={`${quietButton} px-2`}
            >
              {copied === name ? <Check aria-hidden className="size-4 text-ok" /> : <Copy aria-hidden className="size-4" />}
            </button>
          </div>
        </div>
      ))}
      <div className="mt-4 flex items-center gap-3">
        <button type="button" onClick={() => setChecked(true)} className={primaryButton}>
          연결 확인
        </button>
        <p role="status" className="flex items-center gap-1.5">
          {checked && (
            <>
              <Check aria-hidden className="size-4 text-ok" />
              테스트 가입 1건이 확인되었습니다.
            </>
          )}
        </p>
      </div>
      <p className="mt-4 text-muted">인스타그램은 프로필 링크 기준으로 집계합니다. 링크를 누르지 않고 직접 검색해 가입한 경우는 집계되지 않습니다.</p>
    </>
  );
}

/** 실수로 지우지 않도록 프로젝트 이름을 똑같이 적어야 삭제할 수 있다. */
function DeleteProject() {
  const { demo } = useDemo();
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const matches = typed.trim() === demo.project.name;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="mr-auto">콘텐츠, 예약, 통계가 모두 삭제되며 복구할 수 없습니다.</p>
      <button type="button" onClick={() => ref.current?.showModal()} className={`${quietButton} text-danger hover:text-danger`}>
        삭제
      </button>
      <dialog
        ref={ref}
        aria-labelledby="delete-title"
        onClose={() => setTyped("")}
        onClick={(event) => event.target === event.currentTarget && ref.current?.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-line-strong bg-raised text-body shadow-box backdrop:bg-black/60"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (matches) router.push("/demo/new");
          }}
          className="p-5"
        >
          <h2 id="delete-title" className="text-base font-semibold">프로젝트를 삭제할까요?</h2>
          <p className="mt-2">콘텐츠, 예약, 통계가 모두 삭제되며 복구할 수 없습니다. 예약된 콘텐츠도 게시되지 않습니다.</p>
          <label className="mt-4 block">
            삭제하려면 프로젝트 이름을 입력해 주세요: <strong className="font-semibold text-ink">{demo.project.name}</strong>
            <input autoFocus autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} className={`${field} mt-2`} />
          </label>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => ref.current?.close()} className={quietButton}>
              취소
            </button>
            <button
              type="submit"
              disabled={!matches}
              className="inline-flex min-h-11 items-center rounded-lg bg-danger px-3.5 font-medium text-page disabled:opacity-40 sm:min-h-8"
            >
              프로젝트 삭제
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
