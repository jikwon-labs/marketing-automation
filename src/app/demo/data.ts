import type { Channel } from "@/lib/post-check";
import type { PostImage } from "./store";

/** 화면을 보여 주려고 지어낸 예시다. 실제 서비스나 실제 성과가 아니다. */
export const DEMO_PROJECT = {
  id: "5e6ad2",
  name: "영수증 가계부",
  features: "영수증 사진만 찍으면 지출 내역을 자동으로 분류해 주는 가계부입니다. 가계부를 꾸준히 쓰기 어려운 분들을 위한 서비스입니다.\nexample.com",
  mood: "담백하게",
};
export const OTHER_PROJECT = { id: "00b8cd", name: "동네 빵 지도" };

export type Batch = "first" | "next";
export type Post = {
  id: string;
  approach: string;
  channel: Channel;
  isNew?: boolean;
  /** AI 가 이 초안을 만든 이유. */
  basis?: string;
  /** 초안을 쓸 때 참고한 제외한 콘텐츠. */
  avoids?: string;
  /** 예약하거나 올린 팀원. 내가 했으면 비워 둔다. */
  by?: string;
  date: string;
  time: string;
  text: string;
  image?: PostImage;
  /** "AI 수정 요청"을 눌렀을 때 보여 줄 글. */
  revised?: string;
  /** 초안을 쓸 때 본 재료. */
  source?: string;
  /** 게시 3일 후 수치. 인스타그램은 게시물마다 링크 클릭을 셀 수 없어 비워 둔다. */
  metrics?: Metrics;
  /** 아직 3일이 지나지 않은 게시물의 지금까지 수치. */
  live?: Metrics;
};
export type Metrics = { views: number; replies: number; clicks?: number; signups?: number };

export const POSTS: Record<Batch, Post[]> = {
  first: [
    {
      id: "pain",
      metrics: { views: 512, replies: 17, clicks: 9, signups: 1 },
      approach: "공감형",
      channel: "스레드",
      date: "2026-12-23",
      time: "08:30",
      text: "매년 1월에 가계부를 시작했는데, 네 번이나 한 달을 못 넘겼어요.\n\n매번 영수증을 보고 지출 내역을 옮겨 적는 게 귀찮더라고요. 결국 영수증만 지갑에 쌓였어요.",
      revised: "1월에 시작한 가계부를 1월에 포기한 적만 네 번이에요.\n\n영수증을 일일이 옮겨 적는 게 제일 귀찮더라고요.",
    },
    {
      id: "story",
      metrics: { views: 470, replies: 9, clicks: 4, signups: 0 },
      approach: "개발 비하인드",
      channel: "스레드",
      date: "2026-12-24",
      time: "12:10",
      text: "영수증 인식 기능은 이틀 만에 만들었는데, '행사할인 -1,200' 한 줄 때문에 2주를 고민했어요.\n\n결국 바로 위 상품 가격에서 할인액을 빼는 방식으로 해결했습니다.",
      revised: "영수증 인식 기능을 만드는 데 이틀, 할인 처리에 2주가 걸렸어요.\n\n결국 바로 위 상품 가격에 할인을 적용했습니다.",
    },
    {
      id: "feature",
      metrics: { views: 530, replies: 4, clicks: 5, signups: 1 },
      approach: "기능 소개",
      channel: "스레드",
      date: "2026-12-25",
      time: "10:00",
      text: "영수증 사진만 찍으면 식비, 생활용품, 간식 등으로 지출이 자동 분류돼요.\n\n분류가 틀렸다면 한 번만 바꿔 주세요. 다음부터는 수정한 분류를 적용합니다.",
      revised: "영수증 한 장이면 지출 내역이 자동으로 정리돼요.\n\n잘못 분류된 항목은 한 번만 수정하면 됩니다.",
    },
    {
      id: "question",
      metrics: { views: 488, replies: 21, clicks: 6, signups: 1 },
      approach: "질문형",
      channel: "스레드",
      date: "2026-12-26",
      time: "21:00",
      text: "장 보고 나면 영수증 꼼꼼히 확인하시나요?\n\n저는 우유 한 팩이 두 번 계산된 걸 사흘 뒤에 알아챘어요.",
      revised: "장 보고 영수증 확인하는 분 계신가요?\n\n저는 우유가 두 번 계산된 걸 사흘 뒤에 알았어요.",
    },
    {
      id: "scene",
      metrics: { views: 236, replies: 2 },
      approach: "사용 사례",
      channel: "인스타그램",
      date: "2026-12-27",
      time: "11:00",
      text: "일요일 저녁, 지갑에 쌓인 일주일 치 영수증 7장을 한꺼번에 정리했어요.\n이번 주는 밥값보다 간식비가 더 많이 나왔네요.",
      revised: "지갑에 쌓인 영수증 7장을 한 번에 정리했어요.\n이번 주 지출 1위는 간식이네요.",
    },
  ],
  next: [
    {
      id: "next-question",
      basis: "질문형 게시물에 답글이 21개로 가장 많았어요.",
      metrics: { views: 534, replies: 23, clicks: 7, signups: 1 },
      approach: "질문형",
      channel: "스레드",
      date: "2026-12-31",
      time: "21:00",
      text: "가계부 앱을 삭제해 본 적 있으신가요? 이유가 궁금해요.\n\n저는 카드 내역을 하나씩 직접 입력해야 해서 그만뒀어요.",
      revised: "가계부 앱, 왜 지우셨어요?\n\n저는 카드 내역을 하나씩 입력하다가 포기했어요.",
    },
    {
      id: "next-pain",
      basis: "공감형 게시물의 링크 클릭이 9회로 가장 많았어요.",
      avoids: "2b",
      metrics: { views: 601, replies: 19, clicks: 11, signups: 2 },
      approach: "공감형",
      channel: "스레드",
      date: "2027-01-01",
      time: "10:00",
      text: "새해 첫날이라 또 가계부를 샀어요.\n작년 가계부를 펼쳐 보니 2월 3일이 마지막 기록이네요.",
      revised: "올해도 가계부를 새로 샀어요.\n작년에는 2월 3일까지만 썼더라고요.",
    },
    {
      id: "next-reply",
      basis: "지난 게시물 답글에 나온 이야기로 이어 썼어요.",
      metrics: { views: 455, replies: 16, clicks: 5, signups: 0 },
      approach: "질문형",
      channel: "스레드",
      date: "2027-01-02",
      time: "12:10",
      text: "지난 게시물에 할인받은 금액만 따로 보고 싶다는 댓글이 달렸어요.\n\n할인으로 아낀 돈을 한눈에 볼 수 있다면 어떨까요?",
      revised: "이번 달에 할인받은 금액, 따로 확인하고 싶으신가요?\n\n지난 게시물에 남겨주신 의견이에요.",
    },
    {
      id: "next-compare",
      basis: "아직 해 보지 않은 유형이에요.",
      metrics: { views: 312, replies: 5 },
      approach: "전후 비교",
      channel: "인스타그램",
      isNew: true,
      date: "2027-01-03",
      time: "11:00",
      text: "왼쪽은 일주일 동안 쌓인 영수증, 오른쪽은 정리가 끝난 가계부예요.\n옆으로 넘겨 보세요.",
      revised: "쌓여 있던 영수증을 일주일 지출 내역으로 정리했어요.\n옆으로 넘겨 보세요.",
    },
    {
      id: "next-tip",
      basis: "아직 해 보지 않은 유형이에요.",
      avoids: "2a",
      metrics: { views: 498, replies: 8, clicks: 12, signups: 1 },
      approach: "활용 팁",
      channel: "스레드",
      isNew: true,
      date: "2027-01-04",
      time: "08:30",
      text: "가계부를 꾸준히 쓰고 싶다면 지출 항목부터 줄여 보세요.\n\n식비, 쇼핑, 기타.",
      revised: "저는 가계부 항목을 세 개만 써요.\n\n식비, 쇼핑, 기타.",
    },
  ],
};

const LATER: Post[] = [
  {
    id: "l1",
    approach: "개발 비하인드",
    channel: "스레드",
    date: "2027-01-06",
    time: "12:10",
    text: "처음 만든 화면에는 버튼이 11개나 있었어요.\n\n하나씩 덜어내다 보니 지금은 사진 촬영 버튼만 남았습니다.",
    metrics: { views: 521, replies: 11, clicks: 6, signups: 0 },
  },
  {
    id: "l2",
    approach: "질문형",
    channel: "스레드",
    date: "2027-01-08",
    time: "21:00",
    text: "영수증은 언제 정리하세요? 받은 날, 주말, 월말?\n\n저는 월말에 몰아서 하는데 끝까지 해본 적이 없어요.",
    metrics: { views: 562, replies: 18, clicks: 8, signups: 1 },
  },
  {
    id: "l3",
    approach: "공감형",
    channel: "스레드",
    date: "2027-01-11",
    time: "08:30",
    text: "카드 앱에는 '○○마트 84,300원'만 찍혀요.\n\n정작 뭘 샀는지는 영수증을 봐야 알 수 있더라고요.",
    metrics: { views: 583, replies: 15, clicks: 10, signups: 1 },
  },
  {
    id: "l4",
    approach: "기능 소개",
    channel: "스레드",
    date: "2027-01-13",
    time: "10:00",
    text: "이제 흐릿한 영수증도 인식돼요.\n\n인식하지 못한 항목은 직접 입력할 수 있습니다.",
    metrics: { views: 449, replies: 2, clicks: 4, signups: 0 },
  },
  {
    id: "l5",
    by: "teammate@example.com",
    image: { kind: "card", look: "라이트" },
    approach: "사용 사례",
    channel: "인스타그램",
    date: "2027-01-16",
    time: "11:00",
    text: "토요일 장보기 영수증 한 장.\n집에 오는 길에 정리까지 끝냈어요.",
    metrics: { views: 287, replies: 4 },
  },
  {
    id: "l6",
    by: "teammate@example.com",
    approach: "질문형",
    channel: "스레드",
    date: "2027-01-19",
    time: "08:30",
    text: "이번 달에 가장 아까웠던 지출은 뭐였나요?\n\n저는 한 번도 안 간 헬스장 한 달 이용권이요.",
    metrics: { views: 610, replies: 20, clicks: 7, signups: 1 },
  },
  {
    id: "l7",
    approach: "활용 팁",
    channel: "스레드",
    date: "2027-01-21",
    time: "12:10",
    text: "영수증은 구기지 말고 반으로 접어 보관해 보세요.\n\n글자가 안쪽으로 가게 접는 게 좋아요.",
    live: { views: 342, replies: 9, clicks: 4, signups: 0 },
  },
  {
    id: "l12",
    approach: "질문형",
    channel: "스레드",
    date: "2027-01-22",
    time: "08:30",
    text: "가계부, 앱으로 쓰세요? 손으로 쓰세요?\n\n저는 손으로 쓰다가 세 번째 공책에서 포기했어요.",
    live: { views: 128, replies: 5, clicks: 2, signups: 0 },
  },
  {
    id: "l8",
    approach: "공감형",
    channel: "스레드",
    date: "2027-01-23",
    time: "08:30",
    text: "가계부를 쓰면 돈이 모일 줄 알았는데, 첫 달에는 죄책감만 쌓였어요.",
  },
  {
    id: "l9",
    approach: "질문형",
    channel: "스레드",
    date: "2027-01-26",
    time: "21:00",
    text: "커피값, 식비에 넣으세요? 따로 빼세요?\n\n저는 따로 빼 봤다가 깜짝 놀랐어요.",
  },
  {
    id: "l10",
    image: { kind: "card", look: "다크" },
    approach: "전후 비교",
    channel: "인스타그램",
    date: "2027-01-28",
    time: "11:00",
    text: "1월 첫 주와 마지막 주 비교.\n간식비가 이렇게 달라졌어요.",
  },
  {
    id: "l11",
    by: "teammate@example.com",
    approach: "개발 비하인드",
    channel: "스레드",
    date: "2027-01-30",
    time: "12:10",
    text: "한 사용자분이 영수증을 거꾸로 찍어 올리셨어요.\n\n그날 저녁, 뒤집힌 사진도 인식되도록 바로 고쳤습니다.",
  },
  // 같은 날 여러 개를 올리는 예시
  {
    id: "l13",
    approach: "활용 팁",
    channel: "스레드",
    date: "2027-01-26",
    time: "08:30",
    text: "월말에 몰아서 정리하기 힘들다면, 영수증을 받은 자리에서 바로 찍어 보세요.",
  },
  {
    id: "l14",
    image: { kind: "card", look: "컬러" },
    approach: "사용 사례",
    channel: "인스타그램",
    date: "2027-01-26",
    time: "12:10",
    text: "점심값 영수증 5장, 한 주 식비가 한눈에.\n직접 찍어서 비교해 봤어요.",
  },
  {
    id: "l15",
    approach: "기능 소개",
    channel: "스레드",
    date: "2027-01-28",
    time: "18:00",
    text: "한 달 지출을 항목별로 비교해 볼 수 있어요.\n\n지난달보다 늘어난 항목이 맨 위에 나옵니다.",
  },
];

/** "다시 만들기"를 눌렀을 때 차례로 보여 줄, 같은 유형의 다른 이야기. */
export const OTHER_DRAFTS: Record<string, string[]> = {
  공감형: [
    "카드값 문자를 받고 나서야 이번 달을 돌아보게 돼요.\n\n쓴 기억은 없는데 결제 내역은 두 화면이 넘더라고요.",
    "이번 달은 아껴 쓰자고 다짐한 날, 배달을 시켰어요.\n\n다짐도 배고프면 소용이 없네요.",
  ],
  "개발 비하인드": [
    "처음에는 카테고리를 23개나 만들었어요.\n\n써 보니 저도 뭘 골라야 할지 몰라서 8개로 줄였습니다.",
    "구겨진 영수증 100장을 직접 찍어 가며 테스트했어요.\n\n그 주에 편의점 사장님과 많이 친해졌습니다.",
  ],
  "기능 소개": [
    "같은 가게에서 산 물건은 한데 모아 볼 수 있어요.\n\n저는 이걸로 편의점에 얼마나 자주 가는지 알았습니다.",
    "영수증을 여러 장 한꺼번에 올려도 돼요.\n\n날짜별로 알아서 나눠 정리합니다.",
  ],
  질문형: [
    "영수증, 받자마자 버리시나요?\n\n저는 가방 바닥에서 석 달 전 영수증이 나온 적도 있어요.",
    "이번 주에 가장 잘 샀다고 생각하는 건 뭐예요?\n\n저는 3천 원짜리 병따개요.",
    "가계부를 쓴다면 매일이 편하세요, 몰아서 쓰는 게 편하세요?\n\n저는 몰아 쓰다가 늘 포기했어요.",
  ],
  "사용 사례": [
    "여행 다녀와서 영수증 18장을 정리했어요.\n숙소보다 간식에 더 썼더라고요.",
    "둘이 사는 집의 한 달 장보기 영수증이에요.\n누가 뭘 샀는지 이제 묻지 않아도 돼요.",
  ],
  "전후 비교": [
    "정리하기 전 지갑과 정리한 뒤의 지갑이에요.\n두께가 절반이 됐어요.",
    "12월과 1월의 식비를 나란히 놓아 봤어요.\n옆으로 넘겨 보세요.",
  ],
  "활용 팁": [
    "영수증은 받은 자리에서 찍고 바로 버리세요.\n\n집에 가져가면 그때부터 일이 됩니다.",
    "고정비는 월초에 한 번만 적어 두세요.\n\n매일 볼 건 식비 하나면 충분해요.",
  ],
};

/** 온보딩에서 적은 재료. 둘 다 비워 둘 수 있다. */
export type Notes = { built: string; used: string };
/** 겪은 일을 모르면 지어내게 되므로 재료가 있어야만 만드는 초안. */
const NEEDS: Record<string, keyof Notes> = { story: "built", scene: "used" };
/** 겪은 일을 적지 않았을 때 쓰는 글. 서비스 소개에 있는 내용만 쓰고 "제가 겪었다"고 하지 않는다. */
export const PLAIN_DRAFTS: Record<string, string[]> = {
  공감형: [
    "가계부, 시작하기보다 계속 쓰기가 더 어렵죠.\n\n영수증 사진만 찍는 정도라면 조금 더 오래 쓸 수 있지 않을까요?",
    "가계부를 쓰다 멈춘 적이 있다면 이 글을 봐 주세요.\n\n적는 대신 영수증 사진만 찍으면 됩니다.",
  ],
  "기능 소개": [
    "영수증 사진만 찍으면 지출 내역이 자동으로 분류돼요.\n\n가계부를 꾸준히 쓰기 어려웠다면 사진 한 장부터 시작해 보세요.",
    "지출 내역을 직접 분류하지 않아도 돼요.\n\n영수증을 찍으면 가계부가 알아서 나눠 정리합니다.",
  ],
  질문형: [
    "가계부를 쓰다가 그만둔 적 있으신가요?\n\n어떤 점이 가장 번거로웠는지 궁금해요.",
    "지출은 어떻게 기록하고 계세요?\n\n앱, 수첩, 엑셀 중에 무엇을 쓰는지 알려 주세요.",
  ],
};

/** 가진 재료로 쓸 수 있는 첫 초안. 재료 화면을 거치지 않았으면(notes 없음) 모두 적은 예시로 본다. */
export function firstPosts(notes: Notes | undefined, hasSite: boolean): Post[] {
  const has = (key: keyof Notes) => !notes || notes[key].trim() !== "";
  const intro = hasSite ? "서비스 소개, 웹사이트" : "서비스 소개";
  return POSTS.first
    .filter(({ id }) => !NEEDS[id] || has(NEEDS[id]))
    .map((post) => {
      if (NEEDS[post.id]) return { ...post, source: NEEDS[post.id] === "built" ? "만들면서 겪은 일" : "사용자 반응" };
      const [text, revised] = PLAIN_DRAFTS[post.approach];
      if (!has("built")) return { ...post, text, revised, source: intro };
      return { ...post, source: post.approach === "기능 소개" ? intro : "서비스 소개, 만들면서 겪은 일" };
    });
}

export const MATERIAL_KINDS = ["새 기능 출시", "개발 중 겪은 문제", "사용자 피드백", "목표 달성"] as const;
export type MaterialKind = (typeof MATERIAL_KINDS)[number];
export type Material = { id: string; kind: MaterialKind; text: string; when: string; image?: string; draft?: string; state?: "making" | "done" };
/** 소재 종류를 어떤 콘텐츠 유형으로 만들지. */
export const APPROACH_OF: Record<MaterialKind, string> = {
  "새 기능 출시": "기능 소개",
  "개발 중 겪은 문제": "개발 비하인드",
  "사용자 피드백": "사용 사례",
  "목표 달성": "개발 비하인드",
};
/** draft 는 "초안 만들기"를 눌렀을 때 보여 줄 글. */
export const MATERIALS: Material[] = [
  {
    id: "m1",
    kind: "새 기능 출시",
    when: "오늘",
    text: "지난달이랑 항목별로 비교하는 화면 배포함. 늘어난 항목이 맨 위로 올라옴",
    draft: "이번 달에 뭐가 늘었는지 바로 보이게 했어요.\n\n지난달보다 많이 쓴 항목이 맨 위로 올라옵니다. 저는 배달비였어요.",
  },
  {
    id: "m2",
    kind: "개발 중 겪은 문제",
    when: "어제",
    text: "열전사 영수증은 시간이 지나면 글자가 날아가서 인식이 안 됨. 대비 올려서 해결",
    draft: "오래된 영수증은 글자가 흐려져서 도통 읽히질 않더라고요.\n\n사진 대비를 먼저 올리고 읽게 했더니 이제 잘 읽어요.",
  },
  {
    id: "m3",
    kind: "사용자 피드백",
    when: "1월 20일",
    text: "\"영수증 모아만 두다가 처음으로 한 달 다 적어 봤어요\" 라고 메일 옴",
    draft: "\"영수증 모아만 두다가 처음으로 한 달을 다 적어 봤어요.\"\n\n오늘 받은 메일인데, 이 한 줄 때문에 하루 종일 기분이 좋았습니다.",
  },
  {
    id: "m4",
    kind: "목표 달성",
    when: "1월 19일",
    text: "SNS 보고 가입한 사람 10명 넘음",
    draft: "SNS를 보고 가입해 주신 분이 10명을 넘었어요.\n\n숫자는 작지만 한 분 한 분이 정말 반갑습니다.",
  },
];

export const MEMORY_KINDS = ["선호하는 말투", "반응이 좋았던 주제", "자주 수정하는 표현", "고객이 반복해서 묻는 질문"] as const;
export type MemoryKind = (typeof MEMORY_KINDS)[number];
type By = { by: string; date: string };
/** reason 은 AI 가 배운 근거, note 는 사람이 남기는 추가 이유다. 둘 다 없을 수 있다. */
export type Memory = By & { id: string; kind: MemoryKind; text: string; reason?: string; note?: string; edited?: By };
export const MEMORIES: Memory[] = [
  { id: "v1", by: "AI", date: "2026-12-29", kind: "선호하는 말투", text: "광고 문구 대신 직접 겪은 일처럼 쓰기", reason: "제외 사유에서 배움 · \"너무 광고처럼 읽혀요\"" },
  { id: "v2", by: "AI", date: "2027-01-12", kind: "선호하는 말투", text: "느낌표는 쓰지 않기", reason: "초안을 수정하면서 4번 지움" },
  { id: "v3", by: "AI", date: "2027-01-03", kind: "반응이 좋았던 주제", text: "가계부를 쓰다가 그만둔 이유 묻기", reason: "답글 23개 · 질문형 게시물 중 가장 많음" },
  { id: "v4", by: "AI", date: "2027-01-04", kind: "반응이 좋았던 주제", text: "새해마다 가계부를 다시 사는 이야기", reason: "조회수 601회 · 가입 2명" },
  { id: "v5", by: "AI", date: "2027-01-09", kind: "자주 수정하는 표현", text: "\"업로드하세요\" 대신 \"찍어 보세요\"", reason: "초안을 수정하면서 3번 바꿈" },
  { id: "v6", by: "AI", date: "2027-01-15", kind: "자주 수정하는 표현", text: "\"지출 관리\" 대신 \"가계부 쓰기\"", reason: "초안을 수정하면서 3번 바꿈" },
  {
    id: "v9",
    by: "teammate@example.com",
    date: "2027-01-18",
    kind: "자주 수정하는 표현",
    text: "\"고객님\" 대신 \"사용자분\"",
    note: "가게에서 쓰는 말처럼 들려서 바꾸고 싶어요.",
  },
  { id: "v7", by: "AI", date: "2027-01-14", kind: "고객이 반복해서 묻는 질문", text: "영수증 사진은 어디에 저장되나요?", reason: "답글에서 4번 나옴" },
  { id: "v8", by: "AI", date: "2027-01-20", kind: "고객이 반복해서 묻는 질문", text: "카드 내역도 자동으로 가져오나요?", reason: "답글에서 3번 나옴" },
];

/** 이미 제외해 둔 초안. */
export const EXCLUDED: (Post & { reason: string })[] = [
  {
    id: "2a",
    approach: "기능 소개",
    channel: "스레드",
    date: "2026-12-28",
    time: "10:00",
    text: "가계부 앱, 이제 고민하지 마세요!\n\n영수증만 찍으면 모든 지출 관리가 끝납니다.",
    reason: "너무 광고처럼 읽혀요",
    revised: "가계부 쓰는 시간이 아까워서 영수증 찍는 걸로 바꿨어요.\n\n저는 이제 일요일 저녁에 5분만 봐요.",
  },
  {
    id: "2b",
    approach: "공감형",
    channel: "스레드",
    date: "2026-12-29",
    time: "08:30",
    text: "월급날인데 통장에 왜 돈이 없을까요?\n\n저도 매달 같은 생각을 해요.",
    reason: "지난번 공감형 글과 내용이 비슷해요",
    revised: "통장 내역은 봐도 뭘 샀는지는 기억이 안 나더라고요.\n\n그래서 영수증을 버리기 전에 한 장씩 찍어 두기 시작했어요.",
  },
];

/** 한 달 뒤 화면이 쓰는 글 전부. */
export const LIBRARY: Post[] = [...POSTS.first, ...POSTS.next, ...LATER];
export const TODAY = "2027-01-22";
export const NOW = `${TODAY}T13:30`;

type Activity = {
  member: string;
  date: string;
  time: string;
  action: "초안 작성" | "콘텐츠 수정" | "캘린더 일정 등록" | "게시 시간 변경";
  postId: string;
  detail?: string;
};
/** 팀원이 자기 계정 설정에서 정한 표시 이름. */
export const MEMBER_NAMES: Record<string, string> = { "teammate@example.com": "제이" };

/** 팀원이 한 일. 새것부터 적는다. */
export const ACTIVITIES: Activity[] = [
  { member: "teammate@example.com", date: "2027-01-22", time: "11:20", action: "캘린더 일정 등록", postId: "l11", detail: "1월 30일 오후 12:10 게시 예정" },
  { member: "teammate@example.com", date: "2027-01-22", time: "10:45", action: "초안 작성", postId: "l11" },
  { member: "teammate@example.com", date: "2027-01-21", time: "16:10", action: "게시 시간 변경", postId: "l9", detail: "1월 25일 오후 9:00 → 1월 26일 오후 9:00" },
  { member: "teammate@example.com", date: "2027-01-20", time: "14:30", action: "콘텐츠 수정", postId: "l10" },
  { member: "teammate@example.com", date: "2027-01-20", time: "14:05", action: "초안 작성", postId: "l10" },
  { member: "teammate@example.com", date: "2027-01-18", time: "17:40", action: "캘린더 일정 등록", postId: "l6", detail: "1월 19일 오전 8:30 게시 예정" },
  { member: "teammate@example.com", date: "2027-01-15", time: "15:20", action: "캘린더 일정 등록", postId: "l5", detail: "1월 16일 오전 11:00 게시 예정" },
];

/** 내가 글을 쓰는 사이 팀원이 같은 시간에 예약하는 예시. */
export const TEAM_POST: Post = {
  id: "team-booking",
  by: "teammate@example.com",
  approach: "활용 팁",
  channel: "스레드",
  date: "2027-01-24",
  time: "10:00",
  text: "영수증은 받은 날 바로 찍어 두세요.\n\n며칠만 지나도 어디에 썼는지 잘 기억나지 않더라고요.",
};

/** 인스타는 프로필에 건 링크 하나로 센다. */
export const PROFILE_LINK = { clicks: 23, signups: 1 };

/** GA4 로 센 웹사이트 전체 방문. 어제까지 30일이고 지어낸 숫자다. */
export const SITE_VISITS = [31, 28, 30, 33, 27, 18, 16, 14, 36, 52, 38, 29, 34, 22, 35, 21, 39, 24, 19, 41, 26, 37, 22, 17, 25, 18, 16, 44, 27, 25];
/** 게시 전날과 게시한 날의 방문. */
export function visitsAround(date: string) {
  const index = SITE_VISITS.length - (parse(TODAY).getTime() - parse(date).getTime()) / 86_400_000;
  return { before: SITE_VISITS[index - 1] ?? 0, after: SITE_VISITS[index] ?? 0 };
}

/** 처음 본 페이지, 방문, 가입. 방문과 가입 합계는 전체와 같다. */
export const LANDINGS: [string, number, number][] = [["/", 517, 19], ["/pricing", 121, 5], ["/blog/receipt-tips", 206, 3]];

// 서치 콘솔 28일 치. 지어낸 숫자다.
export const SEARCH_CLICKS = [8, 9, 7, 6, 10, 9, 8, 11, 9, 10, 12, 8, 7, 11, 10, 9, 12, 11, 8, 9, 13, 12, 10, 11, 9, 14, 12, 11];
export const SEARCH_SHOWN = [118, 126, 109, 97, 131, 128, 122, 140, 133, 137, 151, 129, 121, 148, 152, 146, 160, 157, 139, 144, 171, 166, 158, 163, 150, 182, 176, 170];
/** 검색어, 클릭, 노출, 평균 순위. */
export const SEARCH_WORDS: [string, number, number, number][] = [
  ["영수증 가계부", 118, 412, 1.8],
  ["가계부 앱", 31, 1240, 18.6],
  ["영수증 스캔", 24, 386, 9.2],
  ["가계부 작심삼일", 9, 96, 5.1],
  ["영수증 정리 방법", 6, 320, 12.7],
  ["영수증 글자 지워짐", 2, 74, 8.3],
];
/** 페이지, 클릭, 노출. */
export const SEARCH_PAGES: [string, number, number][] = [["/", 171, 2304], ["/blog/receipt-tips", 82, 1489], ["/pricing", 23, 231]];

/** 서치 콘솔에서 가져온 검색어. shown 은 최근 28일, before 는 그 전 28일의 노출 수다. */
export const SEARCHES = [
  {
    id: "s1",
    query: "영수증 정리 방법",
    before: 140,
    shown: 320,
    clicks: 6,
    idea: "찾는 사람이 크게 늘었어요. 직접 써 본 정리 순서를 알려 주세요.",
    approach: "활용 팁",
    draft: "영수증 정리, 이 순서로 바꾸고 나서 밀리지 않아요.\n\n받자마자 사진 찍기, 종이는 버리기, 일요일에 한 번 훑어보기. 이게 전부예요.",
  },
  {
    id: "s2",
    query: "가계부 작심삼일",
    before: 45,
    shown: 96,
    clicks: 9,
    idea: "포기한 경험을 물었을 때 답글이 많았어요. 같은 주제로 이어 가 보세요.",
    approach: "공감형",
    draft: "가계부, 며칠까지 써 보셨어요?\n\n저는 최고 기록이 34일이에요. 그 뒤로는 적는 대신 찍기만 하고 있어요.",
  },
  {
    id: "s3",
    query: "영수증 글자 지워짐",
    before: 30,
    shown: 74,
    clicks: 2,
    idea: "노출에 비해 클릭이 적어요. 개발하면서 해결한 방법을 소개해 보세요.",
    approach: "개발 비하인드",
    draft: "오래된 영수증은 글자가 날아가서 저도 읽기 힘들더라고요.\n\n사진 대비를 먼저 올리고 읽게 했더니 흐린 영수증도 인식돼요.",
  },
];

const parse = (date: string) => new Date(`${date}T00:00:00Z`);
const dayFormat = new Intl.DateTimeFormat("ko-KR", { timeZone: "UTC", month: "long", day: "numeric", weekday: "long" });
export const dayLabel = (date: string) => dayFormat.format(parse(date));
export const addDays = (date: string, days: number) => new Date(parse(date).getTime() + days * 86_400_000).toISOString().slice(0, 10);
/** 월요일이 0 이다. */
export const weekday = (date: string) => (parse(date).getUTCDay() + 6) % 7;
export function timeLabel(time: string) {
  const [hour, minute] = time.split(":");
  return `${+hour < 12 ? "오전" : "오후"} ${+hour % 12 || 12}:${minute}`;
}

export function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** 접근별로 묶고 가운데값이 큰 순서로 늘어놓는다. */
export function byApproach(posts: Post[], valueOf: (post: Post) => number | undefined) {
  const groups = new Map<string, number[]>();
  for (const post of posts) {
    const value = valueOf(post);
    if (value !== undefined) groups.set(post.approach, [...(groups.get(post.approach) ?? []), value]);
  }
  return [...groups]
    .map(([approach, values]) => ({ approach, posts: values.length, value: median(values) }))
    .sort((a, b) => b.value - a.value);
}
