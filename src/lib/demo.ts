/** 목업 화면 순서. 바로가기와 /demo/[step] 이 함께 쓴다. */
export const DEMO_GROUPS = [
  { name: "시작", steps: [["login", "로그인"], ["invited", "초대받은 팀원"], ["start", "온보딩: 서비스 소개"], ["experience", "온보딩: 겪은 일"], ["connect", "온보딩: 계정 연결"], ["invite", "온보딩: 팀원 초대"], ["making", "콘텐츠 생성 중"], ["new", "새 프로젝트 추가"]] },
  {
    name: "콘텐츠",
    steps: [
      ["drafts", "초안 검토"],
      ["edit", "초안 수정"],
      ["materials", "소재함"],
      ["excluded", "제외한 콘텐츠"],
      ["accounts", "계정 연결"],
      ["schedule", "예약됨"],
      ["results", "게시 결과"],
      ["broken", "계정 연결 오류"],
      ["calendar", "캘린더"],
      ["past", "지난 게시물"],
      ["write", "직접 작성"],
      ["clash", "작성 중 일정 겹침"],
      ["check", "게시 전 검사"],
      ["image", "카드 이미지"],
    ],
  },
  {
    name: "분석",
    steps: [["stats", "통계"], ["ga4", "GA4"], ["gsc", "Search Console"], ["threads", "스레드 계정"], ["instagram", "인스타그램 계정"], ["advice", "3일 성과 분석"], ["ask", "마케팅 질문"], ["next", "후속 콘텐츠 검토"], ["direction", "다음 달 콘텐츠 계획"], ["notices", "알림"]],
  },
  {
    name: "설정",
    steps: [["memory", "AI 메모리"], ["settings", "프로젝트 설정"], ["cadence", "게시 주기"], ["channels", "연결 계정"], ["team", "팀원"], ["member", "팀원 활동"], ["tracking", "웹사이트 분석 연결"], ["delete", "프로젝트 삭제"], ["account", "계정 설정"], ["email", "메일 미리보기"]],
  },
  { name: "오류", steps: [["missing", "페이지 없음 (404)"]] },
] as const;

export type DemoStep = (typeof DEMO_GROUPS)[number]["steps"][number][0];
export const DEMO_STEPS = DEMO_GROUPS.flatMap((group): (readonly [DemoStep, string])[] => [...group.steps]);

/** 개발 중에만 보인다. 배포한 곳에서 보려면 DEMO_PAGES=1 을 넣는다. */
export const demoEnabled = () => process.env.NODE_ENV !== "production" || process.env.DEMO_PAGES === "1";
