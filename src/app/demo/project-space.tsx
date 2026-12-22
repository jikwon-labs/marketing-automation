"use client";

import { Archive, AtSign, Brain, CalendarDays, Camera, ChartColumn, CircleUserRound, FileCheck2, Globe, History, Inbox, Lightbulb, Search, Settings, SquarePen, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { PageFrame } from "../(app)/page-frame";
import { ProjectNav, type NavSection } from "../(app)/project-nav";
import { demoLogout } from "./actions";
import { ChannelMark } from "./channel";
import { DEMO_PROJECT, OTHER_PROJECT } from "./data";
import { NotificationBell } from "./notifications";
import { useDemo } from "./store";

const PAGES = {
  "초안 검토": { href: "/demo/drafts", icon: FileCheck2 },
  소재함: { href: "/demo/materials", icon: Inbox },
  "제외한 콘텐츠": { href: "/demo/excluded", icon: Archive },
  캘린더: { href: "/demo/calendar", icon: CalendarDays },
  "지난 게시물": { href: "/demo/past", icon: History },
  "직접 작성": { href: "/demo/write", icon: SquarePen },
  통계: { href: "/demo/stats", icon: ChartColumn },
  GA4: { href: "/demo/ga4", icon: Globe },
  "Search Console": { href: "/demo/gsc", icon: Search },
  인사이트: { href: "/demo/advice", icon: Lightbulb },
  스레드: { href: "/demo/threads", icon: AtSign },
  인스타그램: { href: "/demo/instagram", icon: Camera },
  "팀원 활동": { href: "/demo/member", icon: UserRound },
  "AI 메모리": { href: "/demo/memory", icon: Brain },
  "계정 설정": { href: "/demo/account", icon: CircleUserRound },
  "프로젝트 설정": { href: "/demo/settings", icon: Settings },
} as const;
export type PageName = keyof typeof PAGES;

/** 화면마다 같은 메뉴를 붙인다. other 는 계정 연결이 끊긴 두 번째 프로젝트다. */
export function DemoShell({ page, other, actions, children }: { page?: PageName; other?: boolean; actions?: ReactNode; children: ReactNode }) {
  const { demo, drafts, nameOf, set } = useDemo();
  const item = (name: PageName, count?: number) => ({ label: name, ...PAGES[name], current: name === page, count });
  const waiting = drafts(demo.batch).filter((post) => !demo.changes[post.id]?.status).length;

  const sections: NavSection[] = other
    ? [
        { title: "콘텐츠", items: [{ ...item("캘린더"), href: "/demo/broken" }] },
        { title: "연결 계정", items: [{ label: "스레드", href: "/demo/broken", mark: <ChannelMark channel="스레드" />, status: "error" }] },
      ]
    : [
        { title: "콘텐츠", items: [item("초안 검토", waiting), item("소재함"), item("제외한 콘텐츠"), item("캘린더"), item("지난 게시물"), item("직접 작성")] },
        { title: "분석", items: [item("통계"), item("GA4"), item("Search Console"), item("인사이트")] },
        {
          title: "연결 계정",
          items: (["스레드", "인스타그램"] as const).map((channel) => ({
            label: channel,
            href: PAGES[channel].href,
            current: channel === page,
            mark: <ChannelMark channel={channel} />,
            status: demo.accounts[channel] === false ? "error" : "ok",
          })),
        },
        {
          title: "팀원",
          items: demo.members.map((email) => ({
            ...item("팀원 활동"),
            label: nameOf(email),
            current: page === "팀원 활동" && email === (demo.member ?? demo.members[0]),
            onSelect: () => set({ member: email }),
          })),
        },
        { items: [item("AI 메모리"), item("프로젝트 설정")] },
      ];

  return (
    <div className="md:flex">
      <ProjectNav
        projects={[
          { id: DEMO_PROJECT.id, name: demo.project.name, image: demo.project.image, href: "/demo/calendar" },
          { ...OTHER_PROJECT, href: "/demo/broken", alert: "스레드 연결 끊김" },
        ]}
        currentId={other ? OTHER_PROJECT.id : page ? DEMO_PROJECT.id : ""}
        newHref="/demo/new"
        signOutAction={demoLogout}
        account={{ href: "/demo/account", current: page === "계정 설정" }}
        sections={sections.filter(({ items }) => items.length > 0)}
        actions={actions}
      />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

type SpaceProps = { page: PageName; other?: boolean; wide?: boolean; showNotices?: boolean; children: ReactNode };

export function ProjectSpace({ page, other, wide, showNotices, children }: SpaceProps) {
  const Icon = PAGES[page].icon;
  return (
    <DemoShell page={page} other={other} actions={<NotificationBell id="notices-mobile" defaultOpen={showNotices} />}>
      <PageFrame
        wide={wide}
        bar={
          <>
            <Icon aria-hidden className="size-4 text-muted" />
            {page}
            <NotificationBell id="notices" defaultOpen={showNotices} />
          </>
        }
      >
        {children}
      </PageFrame>
    </DemoShell>
  );
}
