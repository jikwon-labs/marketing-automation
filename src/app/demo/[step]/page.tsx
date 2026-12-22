import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEMO_STEPS, type DemoStep } from "@/lib/demo";
import { PageFrame } from "../../(app)/page-frame";
import { AccountSettings } from "../account";
import { Accounts } from "../accounts";
import { Advice, Ask, Direction } from "../advice";
import { NextDrafts } from "../cadence";
import { Calendar } from "../calendar";
import { ChannelPage } from "../channel-page";
import { EmailPreview } from "../email";
import { ExcludedPosts } from "../excluded";
import { Ga4Page } from "../ga4";
import { GscPage } from "../gsc";
import { Making, MissingDrafts } from "../making";
import { Materials } from "../materials";
import { MemberActivity } from "../member";
import { MemoryPage } from "../memory";
import { DemoLogin, Invited, NewProject, StartAccounts, StartNotes, StartProject, StartTeam } from "../onboarding";
import { PastPosts } from "../past";
import type { Draft } from "../post-editor";
import { PostPicker } from "../post-picker";
import { DemoShell, ProjectSpace } from "../project-space";
import { BrokenAccount, Results } from "../results";
import { Settings, type SettingName } from "../settings";
import { Stats } from "../stats";
import type { Writing } from "../store";
import { WritePost } from "../write";

const labelOf = (step: string) => DEMO_STEPS.find(([name]) => name === step)?.[1];

export async function generateMetadata({ params }: PageProps<"/demo/[step]">): Promise<Metadata> {
  return { title: `${labelOf((await params).step) ?? "페이지 없음"} (데모)` };
}

/** 검사와 카드 화면은 직접 작성에 내용을 미리 채운 것이다. */
const DRAFTS: Partial<Record<DemoStep, Draft>> = {
  check: { channel: "스레드", text: "요즘 책상 위에 두고 쓰는 영수증 보관함이에요.\n\n제품은 업체에서 제공받았습니다." },
  image: { channel: "인스타그램", text: "일주일 치 영수증, 아직도 손으로 적으세요?\n사진만 찍으면 지출 내역이 자동으로 정리돼요.", image: { kind: "card", look: "라이트" } },
};
const BOOKING: Writing = {
  channel: "스레드",
  date: "2027-01-24",
  time: "10:00",
  text: "지난달 지출을 정리하다가 배달비만 6만 원 넘게 쓴 걸 알았어요.\n\n한 번에 3천 원이라 가볍게 봤는데, 모아 보니 다르네요.",
};
const SETTINGS: Partial<Record<DemoStep, SettingName>> = {
  settings: "프로젝트",
  cadence: "게시 주기",
  channels: "연결 계정",
  team: "팀원",
  tracking: "웹사이트 분석",
  delete: "프로젝트 삭제",
};

const heading = "px-1 text-xl font-semibold";

function screen(step: DemoStep) {
  switch (step) {
    case "login":
      return <DemoLogin />;
    case "invited":
      return <Invited />;
    case "start":
      return <StartProject />;
    case "experience":
      return <StartNotes />;
    case "connect":
      return <StartAccounts />;
    case "invite":
      return <StartTeam />;
    case "new":
      return (
        <DemoShell>
          <PageFrame bar="새 프로젝트">
            <h1 className="mb-5 px-1 text-xl font-semibold">홍보할 서비스를 소개해 주세요</h1>
            <NewProject />
          </PageFrame>
        </DemoShell>
      );
    case "making":
      return <ProjectSpace page="초안 검토"><Making /></ProjectSpace>;
    case "drafts":
    case "edit":
      return (
        <ProjectSpace page="초안 검토">
          <h1 className={heading}>게시할 콘텐츠를 선택해 주세요</h1>
          <p className="mt-1.5 px-1 text-muted">알려 주신 내용만으로 서로 다른 유형의 초안을 만들었습니다.</p>
          <NextDrafts />
          <PostPicker key={step} batch="first" editing={step === "edit"} />
          <MissingDrafts />
        </ProjectSpace>
      );
    case "next":
      return (
        <ProjectSpace page="초안 검토">
          <h1 className={heading}>다음에 게시할 콘텐츠를 선택해 주세요</h1>
          <p className="mt-1.5 px-1">지난 게시물의 반응을 반영한 콘텐츠 3개와 새로운 유형 2개를 준비했습니다.</p>
          <NextDrafts />
          <PostPicker batch="next" />
        </ProjectSpace>
      );
    case "accounts":
      return <ProjectSpace page="프로젝트 설정"><Accounts /></ProjectSpace>;
    case "schedule":
    case "calendar":
      return <ProjectSpace page="캘린더" wide><Calendar key={step} justScheduled={step === "schedule"} /></ProjectSpace>;
    case "notices":
      return <ProjectSpace page="캘린더" wide showNotices><Calendar /></ProjectSpace>;
    case "results":
      return <ProjectSpace page="캘린더"><Results /></ProjectSpace>;
    case "past":
      return <ProjectSpace page="지난 게시물" wide><PastPosts /></ProjectSpace>;
    case "write":
    case "check":
    case "image":
      return <ProjectSpace page="직접 작성"><WritePost key={step} example={DRAFTS[step]} /></ProjectSpace>;
    case "clash":
      return <ProjectSpace page="직접 작성"><WritePost key={step} booking={BOOKING} /></ProjectSpace>;
    case "stats":
      return <ProjectSpace page="통계" wide><Stats /></ProjectSpace>;
    case "ga4":
      return <ProjectSpace page="GA4" wide><Ga4Page /></ProjectSpace>;
    case "gsc":
      return <ProjectSpace page="Search Console" wide><GscPage /></ProjectSpace>;
    case "settings":
    case "cadence":
    case "channels":
    case "team":
    case "tracking":
    case "delete":
      return <ProjectSpace page="프로젝트 설정"><Settings key={step} open={SETTINGS[step]} /></ProjectSpace>;
    case "member":
      return <ProjectSpace page="팀원 활동"><MemberActivity /></ProjectSpace>;
    case "materials":
      return <ProjectSpace page="소재함"><Materials /></ProjectSpace>;
    case "memory":
      return <ProjectSpace page="AI 메모리"><MemoryPage /></ProjectSpace>;
    case "threads":
      return <ProjectSpace page="스레드" wide><ChannelPage channel="스레드" /></ProjectSpace>;
    case "instagram":
      return <ProjectSpace page="인스타그램" wide><ChannelPage channel="인스타그램" /></ProjectSpace>;
    case "account":
      return <ProjectSpace page="계정 설정"><AccountSettings /></ProjectSpace>;
    case "excluded":
      return <ProjectSpace page="제외한 콘텐츠"><ExcludedPosts /></ProjectSpace>;
    case "email":
      return <EmailPreview />;
    case "broken":
      return <ProjectSpace page="캘린더" other><BrokenAccount /></ProjectSpace>;
    case "advice":
      return <ProjectSpace page="인사이트"><Advice /></ProjectSpace>;
    case "ask":
      return <ProjectSpace page="인사이트"><Ask answered /></ProjectSpace>;
    case "direction":
      return <ProjectSpace page="인사이트"><Direction /></ProjectSpace>;
    case "missing":
      notFound();
  }
}

export default async function DemoPage({ params }: PageProps<"/demo/[step]">) {
  const { step } = await params;
  if (!labelOf(step)) notFound();
  return screen(step as DemoStep);
}
