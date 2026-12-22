# 모락(Morak)

모락은 혼자 제품을 만드는 사람이 인스타그램과 스레드에 꾸준히 소식을 올리도록 돕는 웹 서비스다.

목표는 제품을 만들며 쌓인 이야기를 다음 게시물로 이어 가는 것이다. 새 기능이나 사용자 반응을 소재함에 남기면 모락이 채널별로 일주일 치 초안을 준비한다. 사용자가 글을 골라 승인하면 모락이 게시를 예약하고, 게시 후 반응을 바탕으로 다음에 쓸 주제를 제안한다.

## 지금 해 볼 수 있는 일

- **기본 기능** — `main` 브랜치에서 이메일로 로그인하고 프로젝트를 추가해 프로젝트별 스페이스를 열 수 있다.
- **데모** — [데모 화면](#데모-실행-방법)에서 예시 데이터로 초안 검토, 예약, 성과 확인까지 체험할 수 있다. 실제 계정에 글을 올리지는 않는다.
- **프로젝트** — 초안을 만들고 승인한 글을 예약할 수 있다. 실제 계정 연결과 자동 작업 설정은 [운영 안내](docs/tech/operations.md)를 본다.

## 처음 쓰는 사람

내 사이드 프로젝트 계정이다. 내 계정만 다루면 Meta 앱 심사 없이 Standard Access 로 시작할 수 있다. 남의 계정을 서비스하는 단계는 그 다음이다(`docs/tech/meta-api.md`).

## 실행 방법

Docker 와 Supabase CLI, pnpm 이 필요하다.

1. `pnpm install`
2. `pnpm db:start` 로 시험용 Supabase 를 띄운다. `.env.local` 이 없으면 `.env.example` 을 복사해 만든다. 실행 결과의 `PUBLISHABLE_KEY` 값을 `.env.local` 의 `SUPABASE_PUBLISHABLE_KEY` 에 넣는다. PostgREST 는 14.18 로 고정한다. 그 전 버전은 한동안 쉬었다가 로그인하면 가끔 `JWT issued at future` 로 거절한다([PostgREST 5196](https://github.com/PostgREST/postgrest/issues/5196)). 실제 Supabase 프로젝트를 만들 때도 이 버전 이상인지 본다.
3. 기존 로컬 DB가 있으면 `supabase migration up --local`로 새 테이블과 작업 일정을 적용한다. `pnpm dev` 를 켜고 http://127.0.0.1:3217 을 연다. `localhost` 로 열면 로그인 뒤 주소가 달라져 로그인이 풀린 것처럼 보인다.
4. `SUPABASE_URL`과 `DATABASE_URL`이 모두 로컬인지 먼저 확인한다. 로컬 Supabase에서 `GOOGLE_LOGIN=0`이면 로그인 메일은 실제로 나가지 않는다. http://127.0.0.1:54324 의 시험용 메일함에서 링크를 누른다.

검사: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm db:test`, `pnpm build`, `pnpm test:e2e`(빌드 뒤에 돌린다. 설치된 Chrome 을 쓴다). 브라우저 시험 서버는 `scripts/test-server.mjs`에서 로컬 Supabase만 사용한다. 3218 포트가 사용 중이면 `E2E_PORT=3228 pnpm test:e2e`로 바꾼다.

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

- [결정 기록](DECISIONS.md) — 서비스 이름의 뜻(DECISIONS 7차 61번)과 제품 설계에 관한 결정을 정리한다.

## 근거 표시

조사 문서에는 근거의 무게를 표시해 두었다. **(벤더 글)** 은 도구를 파는 회사의 글, **(벤더 설문)** 은 그런 회사가 돌린 작은 설문, **(검색 요약)** 은 원문을 열지 못하고 검색 결과로만 본 내용이다. 이 셋은 약한 근거로 읽는다. 표시가 없으면 Meta 개발자 문서, 정부 자료, 언론 보도, 판매 페이지 원문 같은 1차 자료다.

## 데모 실행 방법

위 [실행 방법](#실행-방법)의 1~3단계를 마친 뒤 [데모 로그인](http://127.0.0.1:3217/demo/login)을 연다. 데모도 서버에서 `SUPABASE_URL` 과 `SUPABASE_PUBLISHABLE_KEY` 를 확인한다. 이메일로 로그인할 필요 없이 오른쪽 아래 "바로가기"로 화면을 옮겨 다닐 수 있다. 배포 환경에서는 `DEMO_PAGES=1` 을 설정해야 데모가 보인다.
