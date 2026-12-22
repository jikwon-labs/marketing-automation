# 프로젝트 운영 안내

## 로컬에서 확인하기

처음 설치할 때는 README 순서로 실행한다. 이미 로컬 DB를 사용 중이면 `supabase migration up --local`을 실행한다. 기존 데이터를 비우지 않는다. 앱은 로컬 Supabase 주소가 `http://127.0.0.1:54321`일 때 기본 로컬 DB에 연결한다. 다른 환경은 같은 Supabase 프로젝트의 서버용 `DATABASE_URL`을 지정한다. DB 주소와 모든 API 키는 서버 환경 변수로만 관리한다.

- `/`에서 로그인한 뒤 첫 프로젝트의 소개, 경험, 계정, 팀원을 차례로 설정한다. 소개 외에는 건너뛸 수 있다. 그 다음 프로젝트는 소개만 받는다.
- `/demo/login`은 실제 로그인 없이 예시를 보는 화면이다. 배포 환경에서는 `DEMO_PAGES=1`로 켜야 보인다.
- 연결 없이 직접 작성, 이미지 카드, 소재함, 메모리, 기본 문안 생성, 검토, 예약 관리, 수치 직접 기록을 쓸 수 있다. 외부 계정을 연결하기 전에 잡은 예약은 연결한 뒤 캘린더에서 다시 승인한다.
- 게시 시각은 한국 시간이다. 직접 하기와 확인 불가 항목은 실제 채널을 보고 결과를 기록한다. 게시 실패가 확인된 전송 중 일시적 오류에만 최대 두 번 다시 시도한다. 확인 불가는 자동 재전송하지 않는다.
- 외부 검토 링크는 만들 때의 본문만 7일간 보여 준다. 링크 소지자는 문장별 의견을 남길 수 있다. 공유 중지, 제외, 승인 시 링크와 의견을 함께 지운다. 공개 프로필은 공개로 지정한 추적 링크가 있을 때만 열린다.

## 외부 연결

`.env.example`에서 사용할 연결만 채운다. 운영에서는 `APP_URL`에 마지막 슬래시가 없는 HTTPS 주소를 넣는다.

| 설정 | 용도 |
| --- | --- |
| `GOOGLE_LOGIN=1` | [Supabase Google 로그인](https://supabase.com/docs/guides/auth/social-login/auth-google)을 설정한 뒤 켠다. Supabase에서 앱의 `/auth/google`을 리디렉션 허용 목록에 넣는다. Google 콘솔에는 Supabase Auth의 콜백을 등록한다. 로그인 이메일이 일치하는 Google 사용자만 초대 링크로 참여한다. 로컬 시험용 메일 로그인은 기본으로 남겨 두었다. |
| `ANTHROPIC_API_KEY`, `CLAUDE_MODEL` | 두 값이 모두 있으면 [Messages API](https://platform.claude.com/docs/en/api/messages/create)를 호출한다. 소개, 말투, 선택한 글 재료, 최근 글과 제외 사유, 메모리, 전략, 반응 요약이 전달된다. 설정 전에는 입력한 텍스트를 조합해 기본 문안을 제공한다. 인물과 고객의 개인 정보를 소재에 넣지 않는다. |
| `TOKEN_KEY` | 외부 OAuth 토큰을 암호화한다. 무작위 32바이트를 64자리 16진수로 넣는다. 교체하면 기존 연결에 재로그인이 필요하다. |
| `THREADS_CLIENT_ID`, `THREADS_CLIENT_SECRET` | [스레드](https://developers.facebook.com/documentation/threads/get-started/get-access-tokens-and-permissions) OAuth 콜백은 `/connect/threads/callback`이다. `THREADS_EXTRAS=1`을 켜고 다시 연결하면 스토리 공유와 키워드 검색 권한도 요청한다. [Meta의 공식 예제](https://github.com/fbsamples/threads_api/blob/main/src/index.js)를 참고했다. |
| `INSTAGRAM_CLIENT_ID`, `INSTAGRAM_CLIENT_SECRET`, `INSTAGRAM_VERSION` | [인스타그램 로그인](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login) 콜백은 `/connect/instagram/callback`이다. 단일 이미지 게시를 지원한다. 게시 시점에만 미디어의 임시 공개 주소를 발급한다. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | 로그인과 별도로 GA4와 Search Console을 읽는다. 콜백은 `/connect/ga4/callback`, `/connect/gsc/callback`이다. 각각 GA4 속성 번호와 사이트 속성을 입력한다. 가입은 sign_up 이벤트를 센다. |
| `WEBHOOK_VERIFY_TOKEN` | 앱에서 [인스타그램](https://developers.facebook.com/documentation/instagram-platform/webhooks)과 [스레드](https://developers.facebook.com/documentation/threads/webhooks) 이벤트를 구독한다. 주소는 `/api/hooks/instagram`, `/api/hooks/threads`다. 메시지 권한을 더 받으려면 계정을 다시 연결한다. 서명을 확인하고 계정과 이벤트 ID로 중복을 거른다. |
| `RESEND_API_KEY`, `MAIL_FROM` | [Resend](https://resend.com/docs/api-reference/emails/send-email)의 인증된 발신 주소를 쓴다. 개인 설정에서 수신을 켜고 프로젝트와 항목을 선택해야 한다. 본문과 고객 메시지 대신 소식 종류와 로그인 링크만 발송한다. |

## 예약 실행

1. 서버에 무작위 `CRON_SECRET`을 설정한다. 이 값은 토큰 암호화 키나 웹훅 검증 값과 별도로 만든다.
2. [Supabase 예약 호출](https://supabase.com/docs/guides/functions/schedule-functions)을 참고해 Cron, pg_net, Vault를 활성화한다. Vault에 `marketing_origin`과 `marketing_worker_secret`을 각각 앱 주소와 같은 비밀 값으로 저장한다.
3. `scripts/cron.sql`을 실행한다. 매분 `POST /api/worker`를 호출한다. 환경 변수만 넣어서는 예약 작업이 돌지 않는다. 서버가 켜진 곳에서만 호출한다. 예약 시각이 지난 글도 처리하므로 먼저 캘린더를 점검한다.
4. 실제 계정으로 검증하기 전에는 자동 발행을 끈 채로 둔다. 자동 발행은 채널별로 켜고 주간 자동 생성 글에만 적용된다.

## 저장 방식과 한계

- Supabase Auth로 요청자를 확인한다. 서버 전용 private 스키마에 팀과 프로필, 연결, 이미지, 기록, 링크를 저장한다. 프로젝트별 글과 설정은 studio의 JSON 객체로 관리한다. 프로젝트를 잠그고 변경 버전을 검사한다. 로그인한 브라우저에 DB 관리 키나 토큰을 전달하지 않는다.
- 편집 중인 글을 다른 사람이 저장하거나 예약하면 경고가 뜬다. 입력한 글은 편집창에 남으므로 필요한 부분을 복사한 뒤 창을 닫고 최신 글을 다시 연다.
- 사용자가 요청한 생성 작업은 프로젝트당 한 시간에 30회까지 받는다. 요청을 접수할 때 횟수를 센다. AI 응답을 기다리는 동안에는 프로젝트 잠금을 푼다. 통계만 바뀌면 새 결과를 함께 저장하고, 원본이나 관련 설정이 바뀌면 다시 확인하도록 안내한다.
- 같은 글의 성과 알림은 화면에서 하나로 모은다. 메일은 측정 시점마다 한 번씩 보낸다. 주간 목표 알림 메일은 채널별로 한 주에 한 번 보낸다.
- 이미지 원본은 현재 Postgres에 JPEG로 저장한다. 대량 데이터나 복수 고객의 운영 전에는 파일 저장소 이전, 프로젝트 데이터 분할과 작업별 큐가 필요하다.
- 외부 API의 실제 앱 심사, 계정별 권한과 게시 결과, 웹훅 구독, 메일 도착은 운영 계정으로 별도 확인해야 한다. 통합함의 일반 답글 전송과 광고 집행은 플랫폼에서 사람이 진행한다. [인스타그램 키워드 비공개 답장](https://developers.facebook.com/documentation/instagram-platform/private-replies)은 기본으로 꺼져 있다. 소유자가 문구를 승인한 뒤 들어온 댓글 중 6일 이내에 키워드와 정확히 일치한 건만 대상으로 한다. 수신거부, 불만, 스팸을 제외하며 계정과 댓글별로 한 번만 시도한다. 광고 화면의 상한은 앱 안에서 기록한 예산에만 적용된다.
- GA4 없는 사이트는 추적 링크 화면에서 설치 코드를 확인한다. 브라우저가 보낸 전환은 같은 탭에서의 참고 수치다. 결제 서버로 검증한 매출이 아니다.

## 검증 범위

- `TEST_LOCAL_DB=1 pnpm test`는 로컬 DB에 시험용 작업 공간을 만들고 정리한다. 워커 동시 실행, 응답 유실, 토큰 갱신, 성과 수집, 메일 발송, 댓글 중복 처리와 수신거부를 검사한다. 외부 API는 모의 응답을 쓴다.
- `pnpm db:test`는 작업 공간과 프로젝트별 접근 권한을 확인한다. `pnpm build` 후 `pnpm test:e2e`는 로컬 메일함과 브라우저를 사용해 데모와 실제 프로젝트 흐름을 따로 확인한다.
- 운영 전에는 인증 제공자별 로그인과 토큰 갱신, 계정 권한, 영상 외의 단일 이미지 게시, 웹훅, 통계 속성, 결과 메일 수신을 실제 시험 계정으로 확인해야 한다. 앱에 표시되는 연결 상태와 만료 시각은 저장한 연결 기록에 따른다.
- 현재 한계는 동영상·릴스 편집과 게시, 여러 이미지 캐러셀, 스레드 답글 승인 대기열, 외부 광고 계정 자동 제어, 결제 서버의 매출 검증이다. 계정별 연령 분포와 실시간 토큰 진단, 맞춤법·광고 관련 규정 전반의 자동 검수도 제공하지 않는다.
