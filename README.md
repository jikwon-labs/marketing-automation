# marketing-automation

인스타그램과 스레드 마케팅을 자동으로 굴려 주는 웹 서비스다. 지금은 로그인, 프로젝트 추가, 프로젝트별 스페이스까지 만들었다. 글 생성과 계정 연결은 아직 없다.

SNS 대행사가 하는 일은 한 줄로 줄이면 이렇다. 설문으로 브랜드를 받아 적고, 한 달 앞서 캘린더를 짜고, 승인을 받아 예약 게시하고, 댓글에 답하고, 한 달에 한 번 숫자로 보고한다. 이 서비스는 그 반복을 기계가 맡고, 사람은 전략을 고르고 게시 직전에 승인하는 데만 손을 쓰게 하는 것이 목표다.

핵심 가치는 "글을 대신 써 주는 것"이 아니라 **"멈추지 않게 해 주는 것"** 이다. 캡션 생성은 이미 어디서나 되는 기본 기능이다. 다음 달 캘린더가 미리 차 있고, 승인 버튼 하나로 일주일 치가 예약되고, 게시가 실패하면 바로 알려 주고, 매달 1일에 성과가 정리돼 오는 구조를 만든다.

## 처음 쓰는 사람

내 사이드 프로젝트 계정이다. 내 계정만 다루면 Meta 앱 심사 없이 Standard Access 로 시작할 수 있다. 남의 계정을 서비스하는 단계는 그 다음이다(`docs/tech/meta-api.md`).

## 실행 방법

Docker 와 Supabase CLI, pnpm 이 필요하다.

1. `pnpm install`
2. `pnpm db:start` 로 시험용 Supabase 를 띄운다. 끝에 나오는 `PUBLISHABLE_KEY` 를 `.env.example` 을 복사한 `.env.local` 에 적는다. PostgREST 는 14.18 로 고정한다. 그 전 버전은 한동안 쉬었다가 로그인하면 가끔 `JWT issued at future` 로 거절한다([PostgREST 5196](https://github.com/PostgREST/postgrest/issues/5196)). 실제 Supabase 프로젝트를 만들 때도 이 버전 이상인지 본다.
3. `pnpm dev` 를 켜고 http://127.0.0.1:3217 을 연다. `localhost` 로 열면 로그인 뒤 주소가 달라져 로그인이 풀린 것처럼 보인다.
4. 로그인 메일은 실제로 나가지 않는다. http://127.0.0.1:54324 의 시험용 메일함에서 링크를 누른다.

검사: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm db:test`, `pnpm build`, `pnpm test:e2e`(빌드 뒤에 돌린다. 설치된 Chrome 을 쓴다).

## 문서 지도

제품

- `docs/product/overview.md` — 무엇을, 누구를 위해, 어떤 원칙으로 만드는지. 단계별 범위와 만들지 않을 것.
- `docs/product/experiment-loop.md` — 첫 글 묶음을 올리고 3일 뒤 반응으로 다음 글을 정하는 짧은 고리. 새 프로젝트는 여기서 시작한다.
- `docs/product/strategy.md` — 전략(목표, 타깃, 콘텐츠 기둥, 말투, 주기)을 어떻게 뽑고 매달 고쳐 나가는지.
- `docs/product/monthly-loop.md` — 캘린더, 제작, 검수, 승인, 게시, 커뮤니티, 리포트로 이어지는 월간 운영 고리.
- `docs/product/feature-map.md` — 대행사 업무 단계별 자동화 난이도와 기능 목록, 만드는 순서.

기술

- `docs/tech/meta-api.md` — 인스타그램·스레드·광고 API 로 되는 것, 막힌 것, 한도, 접근 단계.
- `docs/tech/architecture.md` — 웹 서비스 구조와 데이터 모델, 스택(DECISIONS 4차).

조사

- `docs/research/agency-operations.md` — SNS 대행사 운영 방식 조사 보고서(2026년 12월). 모든 설계 문서의 근거.
- `docs/research/notes/` — 보고서의 원재료인 분야별 조사 노트 6개(업무 흐름, 조직·가격, 도구·API, 광고·인플루언서, 지표·AI, 국내 시장).
- `docs/research/notes/feature_references.md` — 기능 레퍼런스 조사(2026-12-13). 경쟁 도구·오픈소스에서 가져올 기능과 뺄 기능, Meta API 사실 정정(릴스 음악 등).
- `docs/research/playbook/` — 마케팅 역사, 기법, 국내외 성공·실패 사례 모음. 서비스가 조언할 때 쓰는 재료(2026-12-22 부터).

결정

- `DECISIONS.md` — 설계 판단 기록. 새 결정은 아래에 덧붙인다.

## 근거 표시

조사 문서에는 근거의 무게를 표시해 두었다. **(벤더 글)** 은 도구를 파는 회사의 글, **(벤더 설문)** 은 그런 회사가 돌린 작은 설문, **(검색 요약)** 은 원문을 열지 못하고 검색 결과로만 본 내용이다. 이 셋은 약한 근거로 읽는다. 표시가 없으면 Meta 개발자 문서, 정부 자료, 언론 보도, 판매 페이지 원문 같은 1차 자료다.

## 목업으로 전체 흐름 보기

개발 서버를 켜고 `http://127.0.0.1:3217/demo/login` 을 연다. 로그인이나 DB 없이 모든 화면을 예시 데이터로 볼 수 있다. 오른쪽 아래 "바로가기"로 화면을 옮겨 다닌다. 배포한 곳에서는 보이지 않으며, 보려면 환경 변수 `DEMO_PAGES=1` 을 넣는다.
