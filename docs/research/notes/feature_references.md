# 기능 레퍼런스 조사 (경쟁 도구, 오픈소스, Meta API 변경)

조사 시점: 2026-12-13. 설계 문서(`docs/product/`, `docs/tech/`)를 쓴 뒤 경쟁 도구 기능, 오픈소스 예약 게시 도구의 코드, Meta 변경 기록을 다시 훑어 빠진 기능과 틀린 사실을 찾았다. 근거 표시는 `README.md` 의 "근거 표시"를 따른다. 여기에 더해 **(코드 근거)** 는 공개 저장소의 소스 코드를 직접 읽은 것이다. 코드는 그 도구가 그렇게 구현했다는 뜻이지 Meta 가 보장한다는 뜻은 아니다.

오픈소스 라이선스: Postiz(https://github.com/gitroomhq/postiz-app)는 AGPL-3.0 이라 구조와 흐름만 참고하고 코드는 가져오지 않는다. Mixpost(https://github.com/inovector/mixpost)와 LangChain social-media-agent 는 MIT 다(DECISIONS 2차 11번). Mixpost 무료판은 인스타그램·스레드를 지원하지 않고 페이스북 페이지만 다룬다. 그래서 Mixpost 에서는 플랫폼과 상관없는 게시 작업의 흐름만 참고했다. 유료판(Pro)이 인스타·스레드를 지원한다는 것은 추측이다.

## 1. 먼저 넣을 후보 (1차에 추가)

### 1-1. 연속 게시 기록과 주간 목표

- 내용: 채널별로 주 n회 목표를 두고, 목표를 채운 주가 몇 주째 이어지는지 보여 준다. 이번 주에 빈 날이 생기기 전에 알린다.
- 근거: Buffer Streaks(2025-01) (벤더 글) — https://support.buffer.com/article/907-understanding-streaks-in-buffer . Postiz 의 `apps/orchestrator/src/workflows/streak.workflow.ts` (코드 근거).
- 이 제품에서: Meta API 가 필요 없다. 내 게시 기록만으로 계산한다. 주 목표 기본값은 전략의 주기 칸(`strategy.md`)에서 가져온다. "멈추지 않게 해 준다"는 핵심 가치에 가장 직접 닿는다.

### 1-2. 게시 결과 3분류와 그 주변

- 결과를 성공, 실패, 확인 불가 셋으로 나눈다. 시간 초과는 실패로 보지 않는다. 다시 보내지 않고 "결과 불명"으로 두어 사람이 확인하게 한다. 실제로는 올라갔는데 재시도해서 두 번 게시되는 것을 막기 위해서다.
- 예약 시각이 지났는데 아직 대기 중인 글을 매시간 다시 확인한다.
- 게시 직후 컨테이너 `status_code` 를 폴링해 확인한다.
- 게시 한도에 걸리면 그 계정의 큐를 멈췄다가 `retryAfter` 뒤에 다시 연다.
- 게시 한도 사용량 계기판. 스레드는 `/threads_publishing_limit` 로 사용량을 읽는다(Meta 공식 샘플 https://github.com/fbsamples/threads_api `src/index.js:658`, 코드 근거).
- 토큰 만료 시각에 맞춰 갱신 작업을 미리 예약하고, `debug_token` 으로 토큰 상태를 보여 주는 진단 화면을 둔다.
- 웹훅은 같은 이벤트가 두 번 올 수 있으므로 (계정, 이벤트 id) 를 유니크로 묶어 한 번만 처리한다.
- 근거(코드 근거): Postiz `post.workflow.v1.1.2.ts:76-92`(시간 초과를 결과 불명으로 두기), `missing.post.workflow.ts`(지난 예약 재확인), `refresh.token.workflow.ts`(토큰 갱신 예약). Mixpost `AccountPublishPostJob.php`(MIT, 게시 작업의 확인·한도 처리). 위 항목은 두 도구의 흐름을 합쳐 정리한 것이라, 괄호에 적은 파일 말고는 어느 항목이 어느 파일에서 왔는지 한 줄씩 대응시키지 않았다.

### 1-3. 자체 추적 링크

- 내용: 프로필 링크 페이지나 단축 링크를 직접 운영해 클릭 수를 잰다.
- 왜 1차인가: 피드·릴스의 링크 클릭은 API 에 없다(`docs/tech/meta-api.md`). 1차 KPI 인 "SNS 에서 온 가입"을 재려면 클릭부터 내 쪽에서 세야 한다.
- 근거: Later Linkin.bio (벤더 글) — https://later.com/linkinbio/ . Metricool SmartLinks (벤더 글). Postiz 의 dub 단축 링크 연동.

### 1-4. RSS 로 초안 자동 만들기

- 내용: 내 블로그, 체인지로그, GitHub 릴리스 Atom 피드의 새 글을 아이디어함에 넣고 초안으로 만든다. 바로 게시하지 않고 승인 대기열을 거친다.
- 이 제품에서: 월간 고리의 "매달 1~3일 재료 모으기"를 자동으로 채운다. 사이드 프로젝트에서 가장 꾸준한 재료가 만드는 과정의 기록이라는 `strategy.md` 1단계와 맞물린다.
- 근거: Buffer Feeds (벤더 글) — https://buffer.com/resources/introducing-feeds/ . Postiz AutoPost 기능.

### 1-5. 스레드 링크 5개 게시 전 검사

- 2025-12-22 부터 링크가 5개를 넘는 스레드 글은 컨테이너 단계에서 `THREADS_API__LINK_LIMIT_EXCEEDED` 로 실패한다. 경고가 아니라 게시 전 차단으로 둔다. 넘으면 링크를 첫 답글로 옮기자고 제안한다.
- 근거: Threads 변경 기록 — https://developers.facebook.com/documentation/threads/changelog

## 2. 그다음 후보 (2차)

### 2-1. 승인 때 고친 내용으로 말투 규칙 제안

- 승인 응답을 넷으로 나눈다. 승인, 직접 수정, 말로 고쳐 달라기, 버리기. 직접 수정한 전후 차이를 모아 "이 브랜드는 ~라고 쓰지 않는다" 같은 말투 규칙 후보를 만들고, 반영할지는 사람이 고른다.
- 근거: LangChain social-media-agent `src/agents/reflection/prompts.ts` (MIT, 코드 근거) — https://github.com/langchain-ai/social-media-agent . 카페24 PRO 의 AI 자동생성 좋아요·싫어요 학습 (벤더 글).
- 단계 판단: 응답 4종은 1차 승인 화면에 바로 넣는다(기존 승인 / 수정 요청 / 건너뛰기에 "직접 수정"만 더하면 된다). 직접 수정 전후를 1차부터 저장해 두고, 규칙 제안은 2차에 만든다.

### 2-2. 잘 된 글 다시 쓰기 큐

- 몇 주 지난 상위 게시물을 다른 각도로 다시 써서 승인 대기열에 넣는다. 그대로 다시 게시하지 않는다. 날짜나 가격이 든 글은 대상에서 뺀다.
- 근거: SocialBee 에버그린 큐 (벤더 글).

### 2-3. 스레드 전용 기능

- 투표와 결과(`total_votes`), 주제 태그(`topic_tag`), 24시간 뒤 사라지는 고스트 글, 답글 승인(2026-02), 답글 대상 제한 `reply_control`(위기 때 예약 글 전체를 한 번에 바꾸는 용도), 긴 글 텍스트 첨부와 스포일러, AI 표시 `is_made_with_ai`.
- 스레드 글을 인스타 스토리로 공유: `crossreshare_to_ig`, 권한 `threads_share_to_instagram`(2026-03). 글마다 사람이 켤지 고른다.
- 근거: https://developers.facebook.com/documentation/threads/changelog , https://developers.facebook.com/documentation/threads/create-posts/share-to-ig-stories.md , https://developers.facebook.com/blog/post/2026/04/14/whats-new-in-the-threads-api/

### 2-4. 댓글 키워드 비공개 답장 (private reply)

- 내 게시물에 댓글을 단 사람에게 DM 을 한 번 보낸다. 댓글 뒤 7일 안, 댓글 하나당 1회다. 권한은 `instagram_manage_messages`.
- 근거: https://developers.facebook.com/docs/instagram-platform/private-replies/ . ManyChat (벤더 글). Postiz 의 Automation 모델.
- 판단: 상대가 먼저 댓글을 달기 때문에 "먼저 보내는 DM 영업"은 아니다. 그래도 자동 발송이라 경계선에 있다. 2차로 두고 계정별 꺼짐이 기본, 수신거부 기록 필수, 문구는 미리 승인받는 조건을 붙였다(DECISIONS 2차 10번).

### 2-5. 한국 광고 규정 검사 보강

- AI 가상인물 표시(2026-06-01 시행)는 이미 `monthly-loop.md` 검사 항목에 있다.
- 2026-11-27 부터 식품·화장품·의약품 광고에서 AI 로 만든 가상 전문가의 추천을 금지한다는 내용과 공정위 AI 표시·광고 가이드라인 초안(2026-10)은 처음에 (검색 요약)으로만 확인했다. 2026-12-22 에 법령 원문과 초안 전문을 확인했다. 조문, 시행일, 처분은 `docs/research/playbook/failures-measurement.md` 의 F29, F30 에 있다. 가이드라인은 아직 초안이라 구속력이 없다.

## 3. 넣지 않을 것

- 같은 규모 계정 대비 백분위: 벤더가 자체 고객 데이터로 만든 수치라 검증할 수 없고, "내 과거와 비교한다"는 원칙과 맞지 않는다.
- 자동 좋아요, 자동 팔로우, 맞팔 정리: 국내 마켓에 상품으로 팔린다(크몽 https://kmong.com/gig/641225 ). 증량을 만들지 않는다는 원칙(DECISIONS 1차 7번)과 부딪친다. 2026-04 부터 API 로 좋아요를 누를 수 있게 됐지만 이 용도로 쓰지 않는다.
- Postiz 코드 복사: AGPL-3.0. 구조만 참고한다.

## 4. 3차에 참고할 것

- 공개 미리보기 링크에 문장 단위로 코멘트를 다는 승인 화면(남의 계정 서비스 때).
- 광고는 API 로 만들 때 `PAUSED` 상태로만 만들고, 켜는 것은 사람이 한다.
- Meta 공식 Ads MCP 서버(`mcp.facebook.com/ads`). 도구는 7개 분류로 나뉜다. 리포트·인사이트, 캠페인·광고 세트·광고 만들기와 관리, 카탈로그, 시그널, 문제 해결, A/B 테스트와 전환 상승 연구, 활동 기록. 남의 광고 계정을 다루려면 `ads_mcp_management` 의 Advanced Access 가 필요하다. 오가닉 게시는 다루지 않는다. 출처: https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview , Meta 블로그(2026-07-16) https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/
- 위 `PAUSED` 원칙은 우리 쪽 원칙이다. 공식 Ads MCP 의 쓰기 작업이 `PAUSED` 를 기본값으로 쓰는지는 공식 문서에서 확인하지 못했다. 제3자 구현인 pipeboard-co/meta-ads-mcp 는 `create_campaign` 의 기본값이 `PAUSED` 다(BSL 1.1 라이선스, 코드 근거).

## 5. Meta API 사실 정정과 새로 확인한 것

### 정정: 릴스에 음악을 붙일 수 있다

- 설계 문서와 조사 보고서는 "음악은 API 로 안 된다"고 적었다. 틀렸다. Instagram Audio API 로 릴스 컨테이너에 `audio_configuration`(`audio_id`)을 넣어 음원을 붙일 수 있다.
- 단, 페이스북 로그인과 통합 로그인에서만 되고 인스타그램 로그인에서는 안 된다. 로그인 방식을 고를 때 기준이 된다(DECISIONS 2차 12번).
- 출처: https://developers.facebook.com/docs/instagram-platform/content-publishing/audio-api/
- 확인 못 한 것: `audio_id` 를 어떻게 찾는지(음원 검색 방법), 쓸 수 있는 음원의 범위.

### 인스타그램

- 테스트 릴스(Trial Reels): 미디어 만들기의 `trial_params` 로 게시할 수 있다(2025-11). 출처: https://developers.facebook.com/blog/post/2025/12/03/instragram-api-updates/ . Metricool 도움말에 한도를 넘기면 테스트 릴스가 24시간 넘게 막힐 수 있다는 언급이 있다 (벤더 글).
- 2026-04 업데이트: 게시물 shares 수, 인스타와 교차 게시된 페이스북과 부스트를 합친 views·likes·comments 합계, 협업 게시물 전체 지표, 브랜드를 지정하지 않고 붙이는 광고 표시(paid partnership) 라벨, API 로 좋아요. 출처: https://developers.facebook.com/blog/post/2026/04/22/instagram-api-updates-for-partnerships-metrics-collaboration-and-engagement/
- 2025-12: 협업 초대를 조회하고 수락하는 API.
- 캐러셀 하위 항목에는 `is_ai_generated` 와 `collaborators` 를 넣을 수 없다. Postiz `instagram.provider.ts:886-894` (코드 근거). 공식 문서에서 다시 확인할 것.

### 스레드

- shares 지표: Meta 공식 샘플 https://github.com/fbsamples/threads_api `src/index.js:67` 의 인사이트 요청에 `shares` 필드가 있다 (코드 근거). 설계 문서의 "shares 지표 유무" 질문은 이것으로 풀렸다고 본다.
- clicks 지표: 2025-07 에 API 에 들어왔다. 실제로 값이 받아지는지는 확인하지 못했다. 2026-09 에 스레드 앱의 인사이트 화면에서 클릭이 빠졌다는 보도가 있었다(디지털인사이트 https://ditoday.com/%ec%8a%a4%eb%a0%88%eb%93%9c-%ec%84%b1%ea%b3%bc-%ec%a7%80%ed%91%9c-%ed%95%9c%eb%88%88%ec%97%90-%eb%a9%94%ed%83%80-%ec%9d%b8%ec%95%b1-%eb%b6%84%ec%84%9d-%eb%8f%84%ea%b5%ac-%ec%97%85%eb%8d%b0/ (검색 요약)). 다시 확인할 것으로 둔다.
- `auto_publish_text`(컨테이너 없이 텍스트를 바로 게시): (검색 요약) 수준이라 다시 확인할 것으로 둔다.

## 6. 확인하지 못한 것

- 인스타의 게시 한도 사용량을 읽는 방법(스레드의 `/threads_publishing_limit` 에 해당하는 것).
- `audio_id` 를 찾는 방법과 음원 범위.
- 캐러셀 하위 항목 제한의 공식 문서 근거.
- 스레드 clicks 지표가 실제로 들어오는지, `auto_publish_text` 가 있는지.
- 공정위 AI 표시·광고 가이드라인의 확정본(초안 원문은 2026-12-22 확인, 플레이북 F30).
- 공식 Ads MCP 의 쓰기 작업 기본 상태(`PAUSED` 인지).
