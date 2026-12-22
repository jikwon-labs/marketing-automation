"use client";
import { Campaigns } from "./campaigns";
import { InboxPage } from "./inbox-page";
import {
  MessagesSquare,
  Megaphone,
  Archive,
  AtSign,
  Brain,
  CalendarDays,
  Camera,
  ChartColumn,
  CircleUserRound,
  FileCheck2,
  Globe,
  History,
  Inbox,
  Lightbulb,
  Search,
  Settings,
  SquarePen,
  UserRound,
  Bell,
  Link2,
  House,
  X,
} from "lucide-react";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageFrame } from "../../page-frame";
import { ProjectNav, type NavSection } from "../../project-nav";
import { primaryButton, quietButton } from "@/app/styles";
import { useStableRows } from "@/app/ui/stable-rows";
import { ChannelMark } from "@/app/ui/channel";
import { stamp } from "@/lib/studio";
import { change } from "./actions";
import { SpaceContext, type Props, type Run, useSpace, Action, Form, title, field, panel, row, muted } from "./shared";
import { Drafts, Calendar, Editor, Past } from "./posts";
import { Notes, Config, Account, Member, Team, Links } from "./settings";
import { Stats, Insight, ProviderPage, Connect } from "./analysis";

const pages = {
  inbox: ["댓글·메시지", MessagesSquare],
  campaigns: ["광고와 협업", Megaphone],
  home: ["프로젝트", House],
  drafts: ["초안 검토", FileCheck2],
  materials: ["소재함", Inbox],
  excluded: ["제외한 콘텐츠", Archive],
  calendar: ["캘린더", CalendarDays],
  past: ["지난 게시물", History],
  write: ["직접 작성", SquarePen],
  stats: ["통계", ChartColumn],
  ga4: ["GA4", Globe],
  gsc: ["Search Console", Search],
  advice: ["인사이트", Lightbulb],
  links: ["추적 링크", Link2],
  threads: ["스레드", AtSign],
  instagram: ["인스타그램", Camera],
  member: ["팀원 활동", UserRound],
  memory: ["AI 메모리", Brain],
  settings: ["프로젝트 설정", Settings],
  account: ["계정 설정", CircleUserRound],
} as const;
type Page = keyof typeof pages;
function BellMenu({ id }: { id: string }) {
  const { s, personal } = useSpace();
  const ordered = useStableRows(s.notices);
  const unread = s.notices.filter((n) => !personal?.seen || Date.parse(n.at) > Date.parse(personal.seen)).length;
  return (
    <>
      <button
        className="relative ml-auto rounded-lg p-2.5 hover:bg-hover"
        aria-label={"알림 " + unread + "개"}
        popoverTarget={id}
        onClick={ordered.reset}
      >
        <Bell className="size-5" />
        {!!unread && <span className="absolute top-2 right-2 size-2 rounded-full bg-danger" />}
      </button>
      <div
        id={id}
        popover="auto"
        className="fixed inset-auto top-14 right-3 z-40 max-h-[70dvh] w-[min(24rem,94vw)] overflow-auto rounded-xl border border-line-strong bg-side p-4 text-body shadow-box"
      >
        <div className={row + " justify-between"}>
          <h2 className="mr-auto">알림</h2>
          <button className={quietButton + " disabled:opacity-50"} onClick={ordered.reset} disabled={!ordered.reordered}>최신순</button>
          <Action op="읽음">모두 읽음</Action>
        </div>
        {!s.notices.length && <p className="py-6 text-muted">새 알림이 없습니다.</p>}
        {ordered.rows.map((n) => (
          <Link
            key={n.id}
            href={"?view=" + n.page}
            onClick={() => document.getElementById(id)?.hidePopover()}
            className="mt-2 block border-t border-line py-2 font-normal hover:text-ink"
          >
            <span className="mb-1 block text-xs text-muted">
              {n.topic} · {stamp(n.at)}
            </span>
            {n.text}
          </Link>
        ))}
      </div>
    </>
  );
}
export function StudioApp(props: Props) {
  const { brand: b, s, projects, view, members, accounts, version } = props;
  const [excluding, optimistic] = useOptimistic<string | undefined, string>(undefined, (_, id) => id);
  const page = Object.hasOwn(pages, view) ? (view as Page) : "home";
  const [label, Icon] = pages[page];
  const name = (id: string) => members.find((m) => m.person === id)?.label ?? (id === "system" ? "자동화" : "이전 팀원");
  const router = useRouter();
  const [pending, start] = useTransition();
  useEffect(() => {
    if (page === "write") return;
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 60000);
    return () => clearInterval(interval);
  }, [page, router]);
  const [toast, setToast] = useState<{ message: string; error: boolean }>();

  useEffect(() => {
    if (!toast || toast.error) return;
    const timer = setTimeout(() => setToast(undefined), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  const run: Run = (op, data = {}, success) =>
    start(async () => {
      setToast(undefined);
      const form = data instanceof FormData ? data : new FormData();
      if (!(data instanceof FormData)) for (const [k, v] of Object.entries(data)) form.set(k, v);
      if (op === "제외") optimistic(String(form.get("id")));
      try {
        const result = await change(b.id, version, op, form);
        if (result.message) setToast(result);
        if (!result.error) {
          success?.("savedSource" in result ? result.savedSource : undefined);
          if (result.next) router.push(result.next === "/" ? "/" : "?view=" + result.next);
        }
      } catch {
        setToast({ error: true, message: "연결에 실패했습니다. 다시 시도해 주세요." });
      }
    });
  const item = (v: Page, count?: number) => ({
    label: pages[v][0],
    icon: pages[v][1],
    href: "/projects/" + b.id + "?view=" + v,
    current: v === page,
    count,
  });
  const sections: NavSection[] = [
    {
      title: "콘텐츠",
      items: [
        item("drafts", s.posts.filter((p) => p.status === "초안").length),
        item("materials"),
        item("excluded"),
        item("calendar", s.posts.filter((p) => ["확인 불가", "실패"].includes(p.status)).length),
        item("past"),
        item("write"),
      ],
    },
    { title: "분석", items: [item("stats"), item("ga4"), item("gsc"), item("advice"), item("links")] },
    { items: [item("inbox", props.inbox.filter((i) => !i.resolved).length), item("campaigns")] },
    {
      title: "연결 계정",
      items: (["threads", "instagram"] as const).map((v) => {
        const account = accounts.find((a) => a.provider === v);
        return {
          ...item(v),
          icon: undefined,
          mark: <ChannelMark channel={v === "threads" ? "스레드" : "인스타그램"} />,
          status: account ? (account.problem ? "error" : "ok") : undefined,
        };
      }),
    },
    {
      title: "팀원",
      items: members.map((m) => ({
        ...item("member"),
        current: page === "member" && m.person === props.member,
        label: m.label,
        href: item("member").href + "&member=" + m.person,
      })),
    },
    { items: [item("memory"), item("settings")] },
  ];
  const views = {
    inbox: <InboxPage />,
    campaigns: <Campaigns />,
    home: <Home />,
    drafts: <Drafts />,
    excluded: <Drafts excluded />,
    materials: <Notes />,
    memory: <Notes memory />,
    calendar: <Calendar />,
    past: <Past />,
    write: <Editor />,
    settings: <Config />,
    account: <Account />,
    member: <Member />,
    links: <Links />,
    stats: <Stats />,
    advice: <Insight />,
    ga4: <ProviderPage provider="ga4" />,
    gsc: <ProviderPage provider="gsc" />,
    threads: <ProviderPage provider="threads" />,
    instagram: <ProviderPage provider="instagram" />,
  };
  return (
    <SpaceContext.Provider value={{ ...props, excluding, run, pending, name }}>
      <div className="md:flex">
        <ProjectNav
          currentId={b.id}
          projects={projects.map((p) => ({ ...p, alert: p.failed ? "게시 확인 필요 " + p.failed + "개" : undefined }))}
          sections={sections}
          account={item("account")}
          actions={<BellMenu id="mobile-bell" />}
        />
        <main className="min-w-0 flex-1">
          <PageFrame
            wide={["calendar", "stats", "ga4", "gsc"].includes(page)}
            bar={
              <>
                <Icon className="size-4 text-muted" />
                {page === "home" ? b.name : label}
                <BellMenu id="desk-bell" />
              </>
            }
          >
            <div key={page} className="space-y-5">
              {s.paused && <p className="text-warn">전체 예약 게시가 일시정지됐습니다.</p>}
              {props.connectError && (
                <p role="alert" className="text-danger">
                  계정을 연결하지 못했습니다. 연동 권한과 연결 설정(콜백 주소)을 확인해 주세요.
                </p>
              )}
              {views[page]}
            </div>
          </PageFrame>
        </main>
        {(pending || toast) && (
          <div
            role={toast?.error ? "alert" : "status"}
            className={
              "fixed right-4 bottom-5 z-50 flex h-24 w-[min(24rem,calc(100vw-2rem))] items-center gap-4 rounded-xl border border-line-strong bg-hover px-4 py-3 shadow-box " +
              (toast?.error ? "text-danger" : "text-ink")
            }
          >
            <span key={pending ? "pending" : toast?.message} className="min-w-0 flex-1 max-h-full overflow-y-auto">{pending ? "처리 중…" : toast?.message}</span>
            <button className={pending ? "invisible shrink-0" : "shrink-0"} disabled={pending} onClick={() => setToast(undefined)} aria-label="닫기">
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </SpaceContext.Provider>
  );
}
function Home() {
  const { s, brand: b } = useSpace();
  const step = b.owner ? s.setup : 0;
  return (
    <>
      <header>
        <h1 className={title}>{b.name}</h1>
        <p className="mt-2 whitespace-pre-line">{b.features}</p>
        <div className={row + " mt-2 text-muted"}>
          {b.link_url && (
            <a className="underline" href={b.link_url} target="_blank" rel="noreferrer">
              {b.link_url}
            </a>
          )}
          <span>{b.mood}</span>
        </div>
      </header>
      {step ? (
        <section className={panel}>
          <p className={muted}>
            {step} / 4 · {step === 2 ? "겪은 일" : step === 3 ? "계정 연결" : "팀원 초대"}
          </p>
          {step === 2 ? (
            <>
              <h2 className="text-lg font-semibold">만들면서 어떤 일이 있었나요?</h2>
              <p>적은 내용은 소재함에 저장됩니다. 이름 등 개인정보는 빼 주세요.</p>
              <Form
                op="첫 설정"
                data={{ step: "3" }}
                button="다음"
                secondary={
                  <Action op="첫 설정" data={{ step: "3" }}>
                    건너뛰기
                  </Action>
                }
              >
                <textarea name="story" placeholder="만들면서 겪은 일" className={field} />
                <textarea name="feedback" placeholder="기억에 남는 사용자 반응" className={field} />
              </Form>
            </>
          ) : step === 3 ? (
            <>
              <Connect provider="threads" />
              <Connect provider="instagram" />
            </>
          ) : (
            <Team />
          )}
          {step !== 2 && (
            <div className={row + " justify-between"}>
              <Action op="첫 설정" data={{ step: step === 4 ? "0" : String(step + 1) }}>
                건너뛰기
              </Action>
              {step === 3 && (
                <Action primary op="첫 설정" data={{ step: "4" }}>
                  다음
                </Action>
              )}
              {step === 4 && (
                <Action primary op="시작">
                  첫 초안 만들기
                </Action>
              )}
            </div>
          )}
        </section>
      ) : (
        <Drafts />
      )}
      {!step && (
        <div className={row}>
          <Link href="?view=write" className={primaryButton}>
            직접 작성
          </Link>
          <Link href="?view=calendar" className={quietButton}>
            캘린더
          </Link>
        </div>
      )}
    </>
  );
}
