"use client";

import { ChevronDown, CircleUserRound, House, LogOut, Plus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { signOut } from "./actions";
import { useStableRows } from "@/app/ui/stable-rows";
import { ProjectTile } from "./project-tile";

export type NavItem = {
  label: string;
  href: string;
  icon?: LucideIcon;
  /** 아이콘 대신 쓰는 표시. */
  mark?: ReactNode;
  current?: boolean;
  onSelect?: () => void;
  /** 처리할 개수. 0 이면 숨긴다. */
  count?: number;
  status?: "ok" | "error";
};
export type NavSection = { title?: string; items: NavItem[] };
type Project = { id: string; name: string; image?: string; href?: string; alert?: string; waiting?: number };
type NavProps = {
  projects: Project[];
  currentId?: string;
  newHref?: string;
  signOutAction?: () => Promise<void>;
  /** 선택한 프로젝트의 메뉴. 없으면 홈 하나만 보인다. */
  sections?: NavSection[];
  /** 내 계정 설정. 있으면 맨 왼쪽 줄 아래에 둔다. */
  account?: { href: string; current: boolean };
  /** 휴대폰 위쪽 줄의 오른쪽 자리. */
  actions?: ReactNode;
};

/** 맨 왼쪽 줄. 프로젝트를 오가는 일만 한다. */
function Rail({
  projects,
  currentId,
  newHref = "/projects/new",
  signOutAction = signOut,
  account,
  onPick,
}: NavProps & { onPick?: () => void }) {
  const ordered = useStableRows(projects);
  const square =
    "inline-flex size-11 items-center justify-center rounded-xl text-muted transition-colors hover:bg-hover hover:text-ink";
  return (
    <div className="flex w-17 shrink-0 flex-col items-center border-r border-line bg-rail py-3">
      <ul aria-label="프로젝트" className="flex min-h-0 flex-col items-center gap-2 overflow-y-auto px-2 py-1">
        {ordered.rows.map((project) => (
          <li key={project.id} className="relative">
            <Link
              href={project.href ?? `/projects/${project.id}`}
              title={project.waiting ? project.name + " · 승인 대기 " + project.waiting + "개" : project.name}
              aria-label={project.alert ? `${project.name}, ${project.alert}` : project.name}
              aria-current={project.id === currentId ? "page" : undefined}
              onClick={onPick}
              className="block rounded-xl border-2 border-transparent p-0.5 transition-colors hover:border-line-strong aria-[current=page]:border-ink"
            >
              <ProjectTile large id={project.id} name={project.name} image={project.image} />
            </Link>
            {!!project.waiting && !project.alert && (
              <span
                aria-hidden
                className="pointer-events-none absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-accent px-1 text-center text-xs text-white"
              >
                {project.waiting}
              </span>
            )}
            {project.alert && (
              <span aria-hidden className="absolute -top-0.5 -right-0.5 size-3.5 rounded-full border-2 border-rail bg-danger" />
            )}
          </li>
        ))}
      </ul>
      <Link
        href={newHref}
        title="새 프로젝트"
        aria-label="새 프로젝트"
        aria-current={currentId ? undefined : "page"}
        onClick={onPick}
        className={`${square} mt-2 shrink-0 aria-[current=page]:bg-hover aria-[current=page]:text-ink`}
      >
        <Plus aria-hidden className="size-5" />
      </Link>
      <div className="mt-auto pt-3" />
      {account && (
        <Link
          href={account.href}
          title="계정 설정"
          aria-label="계정 설정"
          aria-current={account.current ? "page" : undefined}
          onClick={onPick}
          className={`${square} shrink-0 aria-[current=page]:bg-hover aria-[current=page]:text-ink`}
        >
          <CircleUserRound aria-hidden className="size-5" />
        </Link>
      )}
      <form action={signOutAction}>
        <button type="submit" title="로그아웃" aria-label="로그아웃" className={square}>
          <LogOut aria-hidden className="size-4.5" />
        </button>
      </form>
    </div>
  );
}

function Sidebar({ project, sections, onPick }: { project: Project; sections: NavSection[]; onPick?: () => void }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col bg-side md:w-58 md:flex-none md:border-r md:border-line">
      <p className="flex h-14 shrink-0 items-center border-b border-line px-4 text-base font-semibold text-ink">
        <span className="truncate">{project.name}</span>
      </p>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-2 py-3">
        {sections.map(({ title, items }, index) => (
          <section key={title ?? index}>
            {title && <h2 className="px-2 pb-1 text-xs font-medium text-muted">{title}</h2>}
            <ul className="space-y-px">
              {items.map(({ label, href, icon: Icon, mark, onSelect, current, count, status }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={current ? "page" : undefined}
                    onClick={() => {
                      onSelect?.();
                      onPick?.();
                    }}
                    className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 transition-colors hover:bg-hover hover:text-ink aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-white md:min-h-8"
                  >
                    {Icon && <Icon aria-hidden className="size-4 shrink-0 opacity-75" />}
                    {mark}
                    <span className="truncate">{label}</span>
                    {status === "ok" && <span aria-hidden className="mr-1 ml-auto size-2 shrink-0 rounded-full bg-ok" />}
                    {status === "error" && <span className="ml-auto shrink-0 text-xs text-danger">연결 끊김</span>}
                    {Boolean(count) && (
                      <span className="ml-auto shrink-0 rounded-full bg-ink px-1.5 text-xs font-semibold text-page tabular-nums">
                        {count}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export function ProjectNav(props: NavProps) {
  const params = useParams<{ id?: string }>();
  const currentId = props.currentId ?? params.id;
  const popoverRef = useRef<HTMLDivElement>(null);
  const current = props.projects.find((project) => project.id === currentId);
  const sections = props.sections ?? [{ items: [{ label: "홈", href: `/projects/${currentId}`, icon: House, current: true }] }];
  const close = () => popoverRef.current?.hidePopover();

  return (
    <>
      <nav aria-label="주 메뉴" className="sticky top-0 hidden h-dvh shrink-0 md:flex">
        <Rail {...props} currentId={currentId} />
        {current && <Sidebar project={current} sections={sections} />}
      </nav>
      <div className="sticky top-0 z-20 flex items-center border-b border-line bg-side p-1.5 md:hidden">
        <button
          type="button"
          popoverTarget="project-menu"
          className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg px-2.5 font-semibold text-ink"
        >
          {current && <ProjectTile id={current.id} name={current.name} image={current.image} />}
          <span className="truncate">{current?.name ?? "새 프로젝트"}</span>
          <ChevronDown aria-hidden className="size-4 shrink-0 text-muted" />
        </button>
        <div
          ref={popoverRef}
          id="project-menu"
          popover="auto"
          className={`m-0 h-dvh max-h-none max-w-[85vw] bg-side p-0 text-body shadow-box backdrop:bg-black/60 open:flex ${current ? "w-80" : "w-17"}`}
        >
          <Rail {...props} currentId={currentId} onPick={close} />
          {current && <Sidebar project={current} sections={sections} onPick={close} />}
        </div>
        {props.actions}
      </div>
    </>
  );
}
