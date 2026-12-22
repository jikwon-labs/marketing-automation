# 프로젝트 운영 안내

## 로컬에서 확인하기

처음 설치할 때는 README 순서로 실행한다. 이미 로컬 DB를 사용 중이면 `supabase migration up --local`을 실행한다. 기존 데이터를 비우지 않는다. 앱은 로컬 Supabase 주소가 `http://127.0.0.1:54321`일 때 기본 로컬 DB에 연결한다. 다른 환경은 같은 Supabase 프로젝트의 서버용 `DATABASE_URL`을 지정한다. DB 주소와 모든 API 키는 서버 환경 변수로만 관리한다.

- `/`에서 로그인한 뒤 첫 프로젝트의 소개, 경험, 계정, 팀원을 차례로 설정한다. 소개 외에는 건너뛸 수 있다. 그 다음 프로젝트는 소개만 받는다.
- `/demo/login`은 실제 로그인 없이 예시를 보는 화면이다. 배포 환경에서는 `DEMO_PAGES=1`로 켜야 보인다.
- 연결 없이 직접 작성, 이미지 카드, 소재함, 메모리, 기본 문안 생성, 검토, 예약 관리, 수치 직접 기록을 쓸 수 있다. 외부 계정을 연결하기 전에 잡은 예약은 연결한 뒤 캘린더에서 다시 승인한다.
- 행사 안내는 서비스 설명이나 선택한 소재의 행사 표현과 날짜 하나를 기준으로 삼는다(DECISIONS 9차 67번). 한국 시간 기준이며 ‘2027년 1월 9일 오후 4시’ 또는 ‘2027-01-09 16:00’처럼 쓴다. 연도를 빼면 원문을 적은 해로 보고, 시작 시간을 읽지 못하면 전날까지만 잡는다. 날짜가 여러 개면 한 행사씩 나눠 적는다. 상대 날짜만 쓴 글이나 직접 작성한 글은 자동 판별 대상에서 빠질 수 있다.
- 행사 초안은 AI 키가 있어도 원문으로 조합한다. 자동 게시를 켠 채널에서도 직접 승인한다. 승인할 때와 예약 작업에서 게시 기한을 검사한다. 원문에서 시작 일정을 바꾸면 기존 글을 덮어쓰지 않고 관련 예약을 초안으로 돌린다. 이미 게시를 시작한 글과 게시한 글은 바꾸지 않는다. 별도로 입력한 소재나 카드 이미지까지 바뀌지는 않는다. 구현과 검사는 `src/lib/promotion.ts`, `src/lib/promotion.test.ts`, `e2e/projects.spec.ts`에 있다.
- 게시 시각은 한국 시간이다. 직접 하기와 확인 불가 항목은 실제 채널을 보고 결과를 기록한다. 게시 실패가 확인된 전송 중 일시적 오류에만 최대 두 번 다시 시도한다. 확인 불가는 자동 재전송하지 않는다.
- 외부 검토 링크는 만들 때의 본문을 7일간 보여 준다. 소유자가 첨부 공유를 선택하면 그때의 이미지와 대체 텍스트 또는 동영상도 보여 준다. 링크 소지자는 문장별 의견을 남길 수 있다. 공유 중지, 제외, 승인 시 링크와 의견을 함께 지운다. 공개 프로필은 공개로 지정한 추적 링크가 있을 때만 열린다.

### 통합본 확인하기

기본 포트가 이미 사용 중이면 빌드한 워크트리에서 `node scripts/test-server.mjs 3227`을 실행한다. 시험용 메일함에서 로그인 링크를 복사하고 주소의 3217을 3227로 바꿔 연다. 이 서버는 로컬 메일 로그인과 로컬 DB만 쓴다. AI와 외부 계정은 꺼져 있다. 실제 키를 설정해 쓸 때는 시험 서버를 종료하고 `pnpm dev`로 실행한다.

- A 게시 · 로컬 완료. 직접 작성에서 여러 이미지의 순서와 설명을 바꾸고 초안 저장 후 다시 연다. 비공개 MP4 업로드와 재생, 외부 검토 중지도 Chrome에서 확인했다. 실제 게시는 실계정 미확인이다.
- B 답글 · 실계정 미확인. 댓글·메시지의 전송과 스레드 승인 대기열은 모의 응답으로 권한 거절, 시간 초과와 중복을 확인했다.
- C 광고 · 실계정 미확인. 광고와 협업에서 계정 설정을 확인한다. 모의 응답으로 서버 상한과 일시정지 요청을 검사했다.
- D 계정 · 실계정 미확인. 스레드와 인스타그램에서 팔로워 연령대를 본다. 모의 응답으로 자료 부족과 권한 누락을 확인했다.
- E 매출 · 로컬 완료. 추적 링크에서 서버 확인 내역을 본다. 실제 로컬 DB로 키 교체와 동시 재전송, 통화별 집계를 확인했다. 실제 결제 서버는 미연결이다.
- F 전략·검수·소재 · 로컬 완료. 인사이트의 기본 전략과 직접 작성의 검수 제안 적용을 확인했다. AI는 모의 응답을 썼고 서비스 페이지 읽기는 문장 추출과 내부 주소 차단을 시험했다.

## 외부 연결

`.env.example`에서 사용할 연결만 채운다. 운영에서는 `APP_URL`에 마지막 슬래시가 없는 HTTPS 주소를 넣는다.

| 설정 | 용도 |
| --- | --- |
| `GOOGLE_LOGIN=1` | [Supabase Google 로그인](https://supabase.com/docs/guides/auth/social-login/auth-google)을 설정한 뒤 켠다. Supabase에서 앱의 `/auth/google`을 리디렉션 허용 목록에 넣는다. Google 콘솔에는 Supabase Auth의 콜백을 등록한다. 로그인 이메일이 일치하는 Google 사용자만 초대 링크로 참여한다. 로컬 시험용 메일 로그인은 기본으로 남겨 두었다. |
| `ANTHROPIC_API_KEY`, `CLAUDE_MODEL` | 두 값이 모두 있으면 [Messages API](https://platform.claude.com/docs/en/api/messages/create)를 호출한다. 소개, 말투, 선택한 글 재료, 최근 글과 제외 사유, 메모리, 전략, 반응 요약이 전달된다. 설정 전에는 입력한 텍스트를 조합해 기본 문안을 제공한다. 인물과 고객의 개인 정보를 소재에 넣지 않는다. |
| `TOKEN_KEY` | 외부 OAuth 토큰을 암호화한다. 무작위 32바이트를 64자리 16진수로 넣는다. 교체하면 기존 연결에 재로그인이 필요하고 매출 서명 키도 다시 발급해야 한다. |
| `THREADS_CLIENT_ID`, `THREADS_CLIENT_SECRET` | [스레드](https://developers.facebook.com/documentation/threads/get-started/get-access-tokens-and-permissions) OAuth 콜백은 `/connect/threads/callback`이다. `THREADS_EXTRAS=1`을 켜고 다시 연결하면 스토리 공유와 키워드 검색 권한도 요청한다. [Meta의 공식 예제](https://github.com/fbsamples/threads_api/blob/main/src/index.js)를 참고했다. |
| `INSTAGRAM_CLIENT_ID`, `INSTAGRAM_CLIENT_SECRET`, `INSTAGRAM_VERSION` | [인스타그램 로그인](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login) 콜백은 `/connect/instagram/callback`이다. 이미지 한 장과 여러 장, 릴스 게시를 지원한다. 게시 시점에만 미디어의 임시 공개 주소를 발급한다. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | 로그인과 별도로 GA4와 Search Console을 읽는다. 콜백은 `/connect/ga4/callback`, `/connect/gsc/callback`이다. 각각 GA4 속성 번호와 사이트 속성을 입력한다. 가입은 sign_up 이벤트를 센다. |
| `WEBHOOK_VERIFY_TOKEN` | 앱에서 [인스타그램](https://developers.facebook.com/documentation/instagram-platform/webhooks)과 [스레드](https://developers.facebook.com/documentation/threads/webhooks) 이벤트를 구독한다. 주소는 `/api/hooks/instagram`, `/api/hooks/threads`다. 메시지 권한을 더 받으려면 계정을 다시 연결한다. 서명을 확인하고 계정과 이벤트 ID로 중복을 거른다. |
| `RESEND_API_KEY`, `MAIL_FROM` | [Resend](https://resend.com/docs/api-reference/emails/send-email)의 인증된 발신 주소를 쓴다. 개인 설정에서 수신을 켜고 프로젝트와 항목을 선택해야 한다. 본문과 고객 메시지 대신 소식 종류와 로그인 링크만 발송한다. |
| `SUPABASE_SERVICE_ROLE_KEY` | 동영상을 쓸 때만 같은 Supabase 프로젝트의 서버 전용 키를 넣는다. 브라우저에는 업로드 전용 주소와 공개 키만 보낸다. |
| `ADS_CLIENT_ID`, `ADS_CLIENT_SECRET` | 광고용 Facebook 앱에 `APP_URL` 뒤에 `/connect/ads/callback`을 붙인 주소를 등록한다. `ads_read`, `ads_management` 권한이 필요하다. |

## 처음 연결하는 순서

1. `.env.local` 또는 배포 환경에 `ANTHROPIC_API_KEY`, `CLAUDE_MODEL`, `TOKEN_KEY`를 넣는다. 암호화 키는 `openssl rand -hex 32`로 만든다. 키를 채팅이나 저장소에 남기지 않는다.
2. 스레드 앱의 키와 콜백을 설정하고 채널에서 연결한다. 이어서 인스타그램을 연결한다. 소유자가 채널의 ‘연결 점검’을 누르면 현재 조회 결과와 저장된 기록을 비교할 수 있다. 연령대는 시간별 수집 때 가져온다. 조회할 수 없으면 이유를 표시한다.
3. 외부에서 열리는 HTTPS 주소를 `APP_URL`에 넣고 콜백을 맞춘다. 동영상은 Storage도 설정한다. 아래 예약 실행을 설정하기 전에 예약 목록과 계정, 문구를 확인한다. 첫 실계정 게시는 계정과 문구를 보여 주고 승인을 받은 뒤 진행한다.
4. GA4·Search Console, 웹훅, 메일, 광고 계정 순으로 필요한 항목을 연결한다. 웹훅 설정 뒤에는 두 채널의 권한을 다시 받는다.

## 예약 실행

1. 서버에 무작위 `CRON_SECRET`을 설정한다. 이 값은 토큰 암호화 키나 웹훅 검증 값과 별도로 만든다.
2. [Supabase 예약 호출](https://supabase.com/docs/guides/functions/schedule-functions)을 참고해 Cron, pg_net, Vault를 활성화한다. Vault에 `marketing_origin`과 `marketing_worker_secret`을 각각 앱 주소와 같은 비밀 값으로 저장한다.
3. `scripts/cron.sql`을 실행한다. 매분 `POST /api/worker`를 호출한다. 환경 변수만 넣어서는 예약 작업이 돌지 않는다. 서버가 켜진 곳에서만 호출한다. 예약 시각이 지난 글도 처리하므로 먼저 캘린더를 점검한다.
4. 실제 계정으로 검증하기 전에는 자동 발행을 끈 채로 둔다. 자동 발행은 채널별로 켜고 주간 자동 생성 글에만 적용된다.

## 게시와 검토

- 이미지 한 장으로 저장한 기존 글도 열린다. 편집창에서 JPG·PNG·WebP 파일을 올리면 JPEG로 바꾼다. 저장은 장당 4MB까지다. 최대 20장의 순서와 대체 텍스트를 정한다. 게시 규격은 [Meta 확인 기록](meta-api.md)을 본다(DECISIONS 8차 62번).
- `pnpm db:start`는 Storage를 포함한다. 이미 Storage 없이 실행했다면 로컬 작업을 마친 뒤 `pnpm db:stop`과 `pnpm db:start`로 다시 켠다. 로컬 키는 `supabase status -o env`의 `SERVICE_ROLE_KEY`다. 마이그레이션이 만드는 [비공개 버킷](https://supabase.com/docs/guides/storage/buckets/creating-buckets) `morak-videos`는 50,000,000바이트, `video/mp4`만 허용한다. 기존 버킷은 설정을 직접 확인한다.
- 동영상은 하나만 올린다. 앱 기준은 3~300초, H.264 또는 HEVC, 가로 1920px 이하, 23~60fps, 편집 목록 없이 웹 스트리밍용으로 내보낸 MP4다. 브라우저가 [업로드 전용 주소](https://supabase.com/docs/reference/javascript/storage-from-createsigneduploadurl)로 직접 올리면 서버가 파일을 확인한다. 미리보기는 서버에서 접근 권한을 확인한다. 게시용 다운로드 주소는 한 시간만 유효하다. 워커는 저장한 컨테이너를 1분 뒤부터 다시 조회한다. 실패하거나 중단한 업로드의 파일은 자동으로 정리하지 않는다.
- 댓글·메시지에서 일반 답장은 사람이 전송을 누를 때만 시도한다. DM은 수신 후 24시간 안에 수신거부하지 않은 사람에게만 보낸다. 확인 불가는 원래 앱에서 확인한다. ‘AI 답글 초안’을 누르면 받은 메시지와 분류가 Claude로 전달된다. 스레드 게시 옵션에서 답글 승인을 켜면 댓글·메시지에서 모락으로 게시한 글을 골라 대기열을 확인하고 승인·거절할 수 있다(DECISIONS 8차 63번).
- 인사이트의 전략은 채널별 72시간 성과가 있으면 그 수치를 근거로 표시한다. AI 설정이 없으면 기본 문구를 쓴다. ‘맞춤법·광고 표시 검수’는 AI 설정이 있으면 작성 중인 본문을 Claude로 보낸다. 광고 표시 제안은 [공정위 추천·보증 심사지침 Ⅴ.6](https://www.law.go.kr/LSW/admRulInfoP.do?admRulSeq=2100000280130)을 참고한 안내다. AI 의견은 게시를 막지 않는다(DECISIONS 8차 66번).
- 소재함의 ‘서비스 페이지 읽기’는 프로젝트 주소의 공개 HTTPS 페이지에서 문장을 추린다. `src/lib/feeds.ts`와 같은 방식으로 내부 주소와 리디렉션을 거부하고 요청을 7초, 본문을 100만 자로 제한한다. 페이지를 실행하거나 AI로 보내지 않는다. ‘이 문장 저장’을 누른 항목만 소재가 된다.

## 광고 계정

소유자가 광고와 협업 화면에 광고 계정 번호를 넣고 Facebook에서 인증한다. 손으로 쓴 기록은 별도로 유지한다. [Meta API 확인 기록](meta-api.md)을 참고한다(DECISIONS 8차 64번).

- 광고를 만들려면 인스타그램 계정을 광고 계정에도 연결한다. 성과가 집계된 추천 게시물, Facebook 페이지 번호, 기존 원화 광고 세트 번호와 일 예산이 필요하다. 설정한 금액과 실제 세트 일 예산이 같고 프로젝트 상한 이하여야 한다. 캠페인에서 예산을 공유하는 세트는 제외한다. 같은 세트와 게시물 조합은 한 번만 요청한다. `PAUSED`로 만든 뒤 광고 관리자에서 직접 켠다.
- 소유자만 캠페인별 자동 정지를 설정한다. 기본값과 재연결 직후 값은 꺼짐이다. 워커는 15분 간격으로 광고 계정의 오늘 지출과 구매당 비용을 확인한다. 설정한 값 중 하나라도 초과하면 해당 캠페인을 하루 한 번까지 정지하고 이유·시각·결과를 기록한다. 구매가 없으면 구매당 비용을 비교하지 않는다. 수집 시차가 있어 실제 지출이 상한을 넘을 수 있다.

## 서버 확인 매출

프로젝트 소유자가 추적 링크에서 ‘서명 키 만들기’를 누른다. 한 번만 표시되는 값을 결제 서버의 비밀 설정에 저장한다. 교체하면 이전 키는 즉시 만료된다. 브라우저 집계와 서버 확인 금액을 분리한다(DECISIONS 8차 65번).

- 결제 서버에서 `POST /api/revenue`에 `application/json`으로 최대 2,048바이트를 보낸다. `brand`는 프로젝트 번호, `link`는 방문 주소의 `utm_content`, `event`는 개별 결제나 환불마다 만든 UUID다. `kind`는 `purchase` 또는 `refund`, `amount`는 원·센트 등 최소 단위의 양의 안전 정수, `currency`는 KRW·USD 같은 [지원 통화](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/supportedValuesOf) 대문자 코드다. 추가 필드와 구매자 개인정보를 보내지 않는다.
- `x-morak-timestamp`는 현재 Unix 초다. 5분 차이까지 받는다. `x-morak-signature`는 표시된 키 문자열로 시각, 마침표, 요청 본문 원본 바이트를 이어 [HMAC-SHA256](https://nodejs.org/api/crypto.html)으로 서명한 소문자 16진수다. Node.js에서는 `createHmac("sha256", key).update(timestamp + ".").update(rawJson).digest("hex")`를 쓴다.
- 재전송할 때는 같은 이벤트 번호와 내용을 쓰고 새 시각으로 서명한다. 첫 저장과 같은 내용의 재전송은 204, 서명·시각 오류는 401, 다른 프로젝트 링크는 403, 같은 번호에 다른 내용은 409다. 환불은 별도 이벤트로 보낸다. 통화별로 매출·환불·순매출을 표시한다. 결제사에 직접 조회하지 않으므로 결제 서버가 확정한 금액만 전송한다. 내역이 있는 링크는 삭제할 수 없다.

## 저장 방식과 한계

- Supabase Auth로 요청자를 확인한다. 서버 전용 private 스키마에 팀과 프로필, 연결, 이미지, 기록, 링크를 저장한다. 프로젝트별 글과 설정은 studio의 JSON 객체로 관리한다. 프로젝트를 잠그고 변경 버전을 검사한다. 로그인한 브라우저에 DB 관리 키나 토큰을 전달하지 않는다.
- 편집 중인 글을 다른 사람이 저장하거나 예약하면 경고가 뜬다. 입력한 글은 편집창에 남으므로 필요한 부분을 복사한 뒤 창을 닫고 최신 글을 다시 연다.
- 사용자가 요청한 생성 작업은 프로젝트당 한 시간에 30회까지 받는다. 요청을 접수할 때 횟수를 센다. AI 응답을 기다리는 동안에는 프로젝트 잠금을 푼다. 통계만 바뀌면 새 결과를 함께 저장하고, 원본이나 관련 설정이 바뀌면 다시 확인하도록 안내한다.
- 같은 글의 성과 알림은 화면에서 하나로 모은다. 메일은 측정 시점마다 한 번씩 보낸다. 주간 목표 알림 메일은 채널별로 한 주에 한 번 보낸다.
- 이미지 원본은 현재 Postgres에 JPEG로 저장한다. 대량 데이터나 복수 고객의 운영 전에는 파일 저장소 이전, 프로젝트 데이터 분할과 작업별 큐가 필요하다.
- 외부 API의 실제 앱 심사, 계정별 권한과 게시 결과, 웹훅 구독, 메일 도착은 운영 계정으로 별도 확인해야 한다. [인스타그램 키워드 비공개 답장](https://developers.facebook.com/documentation/instagram-platform/private-replies)은 기본으로 꺼져 있다. 소유자가 문구를 승인한 뒤 들어온 댓글 중 6일 이내에 키워드와 정확히 일치한 건만 대상으로 한다. 수신거부, 불만, 스팸을 제외하며 계정과 댓글별로 한 번만 시도한다.
- GA4 없는 사이트는 추적 링크 화면에서 설치 코드를 확인한다. 브라우저가 보낸 전환은 같은 탭에서의 참고 수치다. 결제 서버로 검증한 매출이 아니다.

## 검증 범위

- `TEST_LOCAL_DB=1 pnpm test`는 로컬 DB에 시험용 작업 공간을 만들고 정리한다. 워커 동시 실행, 응답 유실, 토큰 갱신, 성과 수집, 메일 발송, 댓글 중복 처리와 수신거부를 검사한다. 외부 API는 모의 응답을 쓴다.
- `pnpm db:test`는 작업 공간과 프로젝트별 접근 권한을 확인한다. `pnpm build` 후 `pnpm test:e2e`는 로컬 메일함과 브라우저를 사용해 데모와 실제 프로젝트 흐름을 따로 확인한다.
- `E2E_VIDEO_FILE`에 위 규격을 만족하는 시험용 MP4의 절대 경로를 넣으면 로컬 Storage 직접 업로드, 영상 재생과 공유 중지까지 검사한다. `scripts/test-server.mjs`는 개인 환경 설정 대신 로컬 Supabase와 시험용 메일 로그인만 사용한다.
- 실계정으로 확인할 항목은 채널별 권한·연령대와 토큰 갱신, 외부에서 서명 주소 읽기, 실제 게시와 답글, 광고 생성·정지, 통계 속성과 웹훅, 결과 메일 도착, AI 응답, 실제 결제 서버의 서명이다. 앱 심사와 권한 승인 여부도 별도로 확인한다.
