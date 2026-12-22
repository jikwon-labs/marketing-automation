# Meta API 로 되는 것과 막힌 것

2026년 12월 조사 기준이다. 출처는 `docs/research/agency-operations.md` 와 `docs/research/notes/tools_and_apis.md`, 2026-12-13 에 고치고 더한 내용은 `docs/research/notes/feature_references.md`. 구현 전에 아래 "다시 확인할 것"부터 공식 문서로 확인한다.

## 접근 단계 (가장 먼저 볼 것)

- 인스타그램 API 는 비즈니스·크리에이터 같은 **프로페셔널 계정만** 지원한다. 개인 계정은 전환이 필요하다.
- 로그인 방식은 인스타그램 로그인, 페이스북 로그인(페이지 연결), 새로 권장하는 통합 로그인 세 가지다. 릴스 음악(Audio API)은 페이스북 로그인과 통합 로그인에서만 되고, 해시태그 검색은 페이스북 로그인이 필요하다. 인스타그램 로그인을 고르면 이 둘이 빠진다(DECISIONS 2차 12번).
- **Standard Access**: 앱에 역할이 있는 계정만 쓴다. 내 계정이나 내가 관리하는 계정이면 이것으로 충분하다. 1차는 여기서 시작한다.
- **Advanced Access**: 남의 계정을 서비스하려면 필요하다. 앱 심사와 사업자 인증을 통과해야 한다. 3차의 관문이다.
- 계정 권한은 비밀번호로 받지 않는다. OAuth 토큰으로만 받는다.

## 인스타그램

되는 것

- 게시: JPEG 단일 이미지, 동영상, 릴스, 스토리, 최대 20장 캐러셀, 테스트 릴스(Trial Reels, 미디어 만들기의 `trial_params`, 2025년 11월. [Meta 블로그](https://developers.facebook.com/blog/post/2025/12/03/instragram-api-updates/))
- 릴스 음악: Audio API 로 릴스 컨테이너에 `audio_configuration`(`audio_id`)을 넣는다. 페이스북 로그인·통합 로그인에서만 된다([Audio API](https://developers.facebook.com/docs/instagram-platform/content-publishing/audio-api/))
- 게시물 삭제, 협업 게시, 협업 초대 조회·수락(2025년 12월), AI 생성 표시 `is_ai_generated`(2026년 6월 추가)
- 댓글 읽기·답글·숨기기, 멘션
- DM 답장(Messaging API)
- 비공개 답장(private reply): 댓글 단 사람에게 댓글 뒤 7일 안, 댓글 하나당 1회 DM. 권한 `instagram_manage_messages`([private replies](https://developers.facebook.com/docs/instagram-platform/private-replies/))
- 인사이트(계정·게시물), 웹훅
- 2026년 4월 추가: 게시물 shares 수, 인스타·교차 게시 페이스북·부스트를 합친 views·likes·comments 합계, 협업 게시물 전체 지표, 브랜드를 지정하지 않는 광고 표시(paid partnership) 라벨, API 로 좋아요([Meta 블로그](https://developers.facebook.com/blog/post/2026/04/22/instagram-api-updates-for-partnerships-metrics-collaboration-and-engagement/)). 좋아요는 자동 좋아요 용도로 쓰지 않는다(DECISIONS 2차 13번)

막힌 것과 한도

- 게시 한도: 24시간 동안 API 게시 100건(캐러셀은 1건). [Instagram 게시 가이드](https://developers.facebook.com/documentation/instagram-platform/content-publishing)의 게시 한도 항목을 기준으로 한다.
- 쇼핑 태그, 필터, JPEG 외 이미지, 릴스·스토리의 대체 텍스트는 API 로 안 된다. 음악은 인스타그램 로그인일 때만 안 된다(위 Audio API).
- [게시 가이드](https://developers.facebook.com/documentation/instagram-platform/content-publishing)에 따라 캐러셀의 AI 표시는 묶음에만 넣는다. 하위 항목의 공동 작업자 제한은 코드 근거만 있다(Postiz `instagram.provider.ts:886-894`).
- 테스트 릴스는 한도를 넘기면 24시간 넘게 막힐 수 있다는 언급이 있다(벤더 글, Metricool 도움말).
- 게시 컨테이너는 만든 뒤 24시간 안에 게시하지 않으면 사라진다.
- DM 은 **사용자가 먼저 보내야** 하고, 그 뒤 24시간(클릭 투 DM 광고 뒤에는 7일) 안에만 답할 수 있다. 사람 상담원용 7일 창이 따로 있다. 텍스트 1,000바이트, 단체방 불가. 먼저 연락하는 영업은 불가능하다.
- 해시태그 검색: 7일에 고유 해시태그 30개, 페이스북 로그인 필요.
- 인사이트는 최대 48시간 늦고 2년까지만 보관된다. 좋아요·댓글·views 는 광고 반응을 뺀 오가닉 수치다. 2026년 4월에 생긴 합계 지표는 부스트가 들어 있으므로 오가닉 수치와 섞지 않는다.
- 스토리 지표는 웹훅으로 잡지 않으면 24시간 뒤 사라진다.
- 피드·릴스의 링크 클릭은 API 에 없다. 링크 클릭은 스토리만 있다. 그래서 자체 추적 링크를 1차에 둔다(DECISIONS 2차 9번).
- 2025년 4월 impressions·plays 가 views 로 바뀌었다. views 는 반복 재생을 세서 더 크게 나온다.

## 스레드

되는 것

- 게시(텍스트, 이미지, 동영상, 캐러셀 2~20장), 답글 관리, 인사이트, 웹훅
- 키워드·주제 태그 검색, 멘션, 투표와 결과(`total_votes`), 주제 태그 달기(`topic_tag`), 위치, 광고
- 24시간 뒤 사라지는 고스트 글, 긴 글 텍스트 첨부와 스포일러, AI 표시 `is_made_with_ai`, 답글 대상 제한 `reply_control`
- 2026년 추가: 답글 승인 대기 관리(2월), 스레드 글을 인스타 스토리로 공유(3월, `crossreshare_to_ig`, 권한 `threads_share_to_instagram`), 페이지 기반 스레드 계정과 기존 [Facebook·Instagram 글의 스레드 광고 전환](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/threads-ads/creation/use-posts-as-ads)(4월)
- 게시 한도 사용량 조회 `/threads_publishing_limit`(Meta 공식 샘플 [fbsamples/threads_api](https://github.com/fbsamples/threads_api) `src/index.js:658`)
- 출처: [Threads 변경 기록](https://developers.facebook.com/documentation/threads/changelog), [인스타 스토리 공유](https://developers.facebook.com/documentation/threads/create-posts/share-to-ig-stories.md), [2026년 4월 Threads API 소식](https://developers.facebook.com/blog/post/2026/04/14/whats-new-in-the-threads-api/)

막힌 것과 한도

- 24시간 동안 게시 250건, 답글 1,000건, 삭제 100건
- 글 500자, 링크 5개, 동영상 5분. 링크 5개 초과는 2025년 12월 22일부터 컨테이너 단계에서 `THREADS_API__LINK_LIMIT_EXCEEDED` 로 실패한다. 게시 전 검사에서 막는다.
- 키워드 검색: 사용자당 24시간 2,200회. 단 **앱 심사 전에는 자기 글만** 검색된다.
- DM API 는 변경 기록 어디에도 없다. 소통 자동화는 답글·멘션·답글 승인까지다.
- 지표: views, 좋아요, 답글, 리포스트, 인용, shares, 클릭, 팔로워, 팔로워 분포(100명 이상). shares 는 Meta 공식 샘플의 인사이트 요청에 있다(`src/index.js:67`, 코드 근거). 클릭은 2025년 7월 API 에 들어왔지만 실제로 값이 받아지는지는 확인하지 못했고, 2026년 9월 앱 인사이트 화면에서는 빠졌다는 보도가 있다([디지털인사이트](https://ditoday.com/%ec%8a%a4%eb%a0%88%eb%93%9c-%ec%84%b1%ea%b3%bc-%ec%a7%80%ed%91%9c-%ed%95%9c%eb%88%88%ec%97%90-%eb%a9%94%ed%83%80-%ec%9d%b8%ec%95%b1-%eb%b6%84%ec%84%9d-%eb%8f%84%ea%b5%ac-%ec%97%85%eb%8d%b0/) (검색 요약)).

## 광고 (3차)

- Marketing API 로 캠페인 만들기, 예산, 소재, 성과 조회가 된다.
- Ad Rules Engine 으로 조건에 따라 광고를 끄고 켜고 예산을 옮긴다. **조건이 바뀌는 즉시 도는 트리거 규칙은 API 에만 있고 광고 관리자 화면에는 없다.**
- 부스트는 이미 올린 글에서만 시작하고 목표가 좁다(참여, 조회, 프로필 방문, 링크 클릭, 메시지). 전환·가입을 노리면 캠페인을 써야 한다.
- 스레드 광고는 2026년 1월 전 세계로 확대됐고, 같은 캠페인의 게재 위치 하나다.
- 파트너십 광고(크리에이터 콘텐츠에 광고비 붙이기)도 API 로 만들 수 있다.
- Meta 공식 Ads MCP 서버가 있다(`mcp.facebook.com/ads`). 도구는 7개 분류로 나뉜다. 리포트·인사이트, 캠페인·광고 세트·광고 만들기와 관리, 카탈로그, 시그널, 문제 해결, A/B 테스트와 전환 상승 연구, 활동 기록. 남의 광고 계정을 다루려면 `ads_mcp_management` 의 Advanced Access 가 필요하고, 오가닉 게시는 다루지 않는다([Ads MCP 개요](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview), [Meta 블로그 2026-07-16](https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/)). 3차에 검토한다.
- API 로 광고를 만들 때는 일시정지(`PAUSED`) 상태로만 만들고, 켜는 것은 사람이 한다(3차 원칙). 공식 Ads MCP 의 쓰기 작업이 `PAUSED` 를 기본값으로 쓰는지는 확인하지 못했다. 제3자 구현 pipeboard-co/meta-ads-mcp 는 `create_campaign` 기본값이 `PAUSED` 다(BSL 1.1, 코드 근거). 어느 쪽이든 우리 코드에서 상태를 직접 지정한다.

## 플랫폼 정책

- 2026년 12월부터 인스타그램은 사실처럼 보이는 AI 이미지에 표시를 의무화했다. 표시하지 않은 사실적 AI 콘텐츠는 팔로워가 아닌 사람에게 추천되지 않는다. 표시 자체는 도달을 줄이지 않는다(TechCrunch 2026-12-02).
- 한국 공정위 추천·보증 심사지침: 인스타그램은 캡션 첫 줄이나 사진 위·첫 해시태그에 표시, 영어만 쓴 표시는 부족, 2026년 6월 1일부터 AI 가상인물 표시.
- 2026년 11월 27일부터 식품·화장품·의약품 광고에서 AI 가상 전문가 추천을 금지한다는 내용과 공정위 AI 표시·광고 가이드라인 초안(2026년 10월)은 (검색 요약)으로만 봤다([법률신문](https://www.lawtimes.co.kr/news/articleView.html?idxno=229327)). 아래 "다시 확인할 것"에 있다.

## 모락에서 쓰는 기능 확인 (2026-12-22)

- 풀림(2026-12-22) · [인스타그램 미디어](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media)와 [스레드 게시](https://developers.facebook.com/documentation/threads/posts)는 캐러셀 최대 20장이다. 이미지별 `alt_text`를 보낸다. [스레드 게시 필드](https://developers.facebook.com/documentation/threads/reference/publishing)의 AI 표시도 묶음에만 넣는다. [인스타그램 게시](https://developers.facebook.com/documentation/instagram-platform/content-publishing)는 `status_code`, [스레드](https://developers.facebook.com/documentation/threads/troubleshooting)는 `status`로 준비를 확인한다(DECISIONS 8차 62번).
- 풀림(2026-12-22) · [인스타그램 댓글](https://developers.facebook.com/documentation/instagram-platform/comment-moderation)과 [메시지](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/messaging-api)는 각각 `instagram_business_manage_comments`, `instagram_business_manage_messages`를 요청한다. [스레드 답글](https://developers.facebook.com/documentation/threads/retrieve-and-manage-replies/create-replies)은 `reply_to_id`로 원문을 지정한다. [승인 관리](https://developers.facebook.com/documentation/threads/reply-management)는 `threads_read_replies`, `threads_manage_replies`를 요청한다. `enable_reply_approvals`는 고스트 글에 쓸 수 없다(DECISIONS 8차 63번).
- 풀림(2026-12-22) · [Marketing API 권한](https://developers.facebook.com/documentation/ads-commerce/marketing-api/get-started/authorization)은 별도 Facebook 로그인으로 받는다. [계정 성과](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights)를 읽고 [기존 인스타그램 게시물](https://developers.facebook.com/documentation/ads-commerce/instagram/ads-api/guides/use-posts-as-ads)로 [광고](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/ads)를 만든다. [캠페인 변경](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-campaign-group)은 일시정지에만 쓴다(DECISIONS 8차 64번).
- 일부 풀림(2026-12-22) · [스레드](https://developers.facebook.com/documentation/threads/insights)와 [인스타그램](https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights)은 팔로워 100명부터 `follower_demographics`의 `age` 분포를 요청한다. [스레드 토큰 점검](https://developers.facebook.com/documentation/threads/troubleshooting/debug-access-token)에서 현재 유효 여부와 권한, 만료를 본다. [인스타그램 로그인](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login)에서 같은 점검을 지원하는지는 확인하지 못했다. [계정](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started), [게시 한도](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/content_publishing_limit), [인사이트](https://developers.facebook.com/documentation/instagram-platform/insights)를 읽고 나머지는 연결 기록으로 표시한다.

## 다시 확인할 것

- 풀림(2026-12-22) · [Instagram 게시 가이드](https://developers.facebook.com/documentation/instagram-platform/content-publishing)는 직전 24시간 API 게시 100건으로 설명한다.
- 일부 풀림(2026-12-22) · [Instagram 게시 가이드](https://developers.facebook.com/documentation/instagram-platform/content-publishing)에 따르면 게시 요청 당시 Meta가 미디어를 공개 주소에서 읽을 수 있어야 한다. 특정 저장소나 서명 주소의 허용 여부는 명시적으로 확인하지 못했다.
- 풀림(2026-12-22) · [인스타그램 로그인](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login)과 [스레드](https://developers.facebook.com/documentation/threads/get-started/long-lived-tokens)의 장기 토큰은 60일간 유효하다. 만료 전에 각 호스트의 /refresh_access_token 으로 갱신한다. 스레드는 발급 후 24시간이 지나야 한다.
- Business Discovery 로 다른 프로페셔널 계정의 공개 게시물·지표를 어디까지 읽을 수 있는지.
- 풀림(2026-12-13): 댓글 단 사람에게 보내는 DM(private reply)은 댓글 뒤 7일 안, 댓글 하나당 1회, 권한 `instagram_manage_messages`. 출처는 위 "되는 것".
- 풀림(2026-12-13): 릴스 음악은 Audio API 로 붙인다(페이스북·통합 로그인만). 공동 작업자는 협업 게시로 되고 캐러셀 하위 항목에는 못 넣는다(코드 근거). 커버 이미지는 아직 확인하지 못했다.
- 릴스 음원의 `audio_id` 를 어떻게 찾는지, 쓸 수 있는 음원 범위.
- 일부 풀림(2026-12-22) · [게시 가이드](https://developers.facebook.com/documentation/instagram-platform/content-publishing)는 캐러셀 하위 항목에 `is_ai_generated`를 넣으면 오류가 난다고 명시한다. [미디어 참조](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media)에서 하위 항목의 `collaborators` 금지 문구는 확인하지 못했다.
- 풀림(2026-12-22) · [Instagram 게시 가이드](https://developers.facebook.com/documentation/instagram-platform/content-publishing)의 `GET /{IG_ID}/content_publishing_limit` 으로 사용량을 읽는다.
- 풀림(2026-12-13): 스레드 shares 지표는 있다(Meta 공식 샘플 `src/index.js:67`). 스레드 API 의 공식 미지원 목록과 예약 게시 지원 여부는 아직 확인하지 못했다.
- 스레드 clicks 지표가 실제로 받아지는지(2025년 7월 API 추가, 2026년 9월 앱 인사이트에서 빠졌다는 보도).
- 스레드 `auto_publish_text`(컨테이너 없이 텍스트 바로 게시)가 있는지. 지금은 (검색 요약) 수준이다.
- 2026년 11월 27일 시행이라는 식품·화장품·의약품 광고의 AI 가상 전문가 추천 금지와 공정위 AI 표시·광고 가이드라인 초안(2026년 10월)의 원문.
- 공식 Ads MCP 의 쓰기 작업 기본 상태가 `PAUSED` 인지.
- 자동 응답·자동 게시에 대한 Meta 스팸·자동화 정책.
- Standard Access 상태에서 웹훅이 내 계정 이벤트를 모두 받는지.
