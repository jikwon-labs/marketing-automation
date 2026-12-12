# Paid Social (Meta: Instagram/Threads) and Influencer Marketing Operations — Global and Korea

Research date: 2026-12-07. Region labels: [Global], [US], [Korea]. Most tool, benchmark and cost figures come from vendor or agency blogs; this is flagged where it applies.

## 1. Paid social: planning, creative testing, optimization, reporting, tools, Threads, API

### Takeaway
[Global] Agency paid-social work on Meta follows a loop: pick an objective, set audiences and budget (often Advantage+), produce many creative variants, test them in Meta's native Creative Testing tool or in separate ad sets, use rules to pause losers and scale winners, then report from the Insights data. Nearly every step after planning can be reached through the Marketing API: the Ad Rules Engine, the Insights API, partnership-ad creation, and an Ads MCP server. Threads ads are now a placement inside the same campaigns, rolled out to all users worldwide from January 2026.

### Cited Findings
**Campaign planning (objectives, boost vs Ads Manager)**
- [Global] Meta moved Ads Manager to a simplified set of 6 campaign objectives; older objectives stayed available "for a limited time" — [Meta help PDF via ClubRunner](https://clubrunner.blob.core.windows.net/00000050083/en-ca/files/sitepage/public-image/boosting-facebook/How-to-Boost-on-Facebook-021523.pdf)
- [Global] Boosted posts offer only a short list of goals (post engagement, ThruPlays, profile visits, link clicks, messages). They cannot optimize for conversions, leads or purchases. Ads Manager gives more objectives, placements and targeting detail — [Relevant Audience](https://www.relevantaudience.com/facebook-ads/what-is-a-boosted-post/); [Hootsuite](https://blog.hootsuite.com/boosted-posts-vs-ad/); [Madgicx](https://madgicx.com/answers/boost-post-vs-ads-manager)
- [Global] A boost costs the same per auction as an ad. The real difference is the narrower goal set, and a boost must start from a post that is already published — [AIAD](https://aiad.com.au/blog/facebook-ads-vs-boosted-posts/)
- [Global] An existing organic Instagram post (the brand's own or a creator's) can also be promoted through the API as a partnership ad — [Meta Marketing API: Boost Existing Instagram Media as Partnership Ads](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ads-creation/boost-existing-post)

**Creative production and testing**
- [Global] Meta's native Creative Testing tool compares up to 5 creative variants. It forces delivery to the new test ads while keeping the existing campaign's learnings intact (this cites Meta's help center through a third party) — [First Pier](https://www.firstpier.com/resources/meta-ads-creative-testing)
- [Global] A practical Advantage+ creative test: turn off every enhancement in the control, and in the test version keep only the enhancements you would leave running for months — [Sagnik Bhattacharya](https://sagnikbhattacharya.com/blog/test-meta-advantage-plus-creative-small-budget)
- [Global] One 2026 practitioner talk says brands and agencies should expect to test 4x or more creative in 2026 than in 2024 — [Motion (Jan 2026 talk)](https://motionapp.com/library/talk/the-new-meta-ads-testing-strategy-10-ads-vs-100-ads/)
- [Global] Meta launched the "Muse Image" generative model on July 7, 2026 and said agencies and advertisers would get it inside Advantage+ creative within weeks. This comes from trade coverage; no Meta primary source was found — [Single Grain](https://www.singlegrain.com/?p=80860); [Digital Applied](https://www.digitalapplied.com/blog/agentic-paid-media-creative-testing-workflow-2026)
- [Global] Brainlabs (an agency) warns that AI-generated creative variants break classic one-variable testing, so brands may not know what actually worked — [PPC Land](https://ppc.land/brainlabs-warns-metas-ai-creative-could-leave-brands-unsure-what-worked/)
- [Global] Vendor frameworks (Bïrch, Madgicx) describe a structured creative-testing cadence: concept → variants → test → scale winners — [Bïrch blog](https://bir.ch/blog/meta-ad-creative-testing-framework); [Madgicx](https://madgicx.com/blog/meta-creative-ab-testing)

**Optimization automation and the Marketing API**
- [Global] The Ad Rules Engine is Meta's "central rule management service" that manages ads automatically based on rules you define. Rules are schedule-based or trigger-based, and each rule has an evaluation_spec plus an execution_spec (the action) — [Meta Ad Rules Engine docs](https://developers.facebook.com/docs/marketing-api/ad-rules)
- [Global] Trigger-based rules are evaluated in near real time as soon as an ad's metadata or insights change. They are API-only (not in the Ads Manager UI) and support only time presets that include TODAY — [Meta: trigger-based rules](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-rules/guides/trigger-based-rules); [Evaluation spec](https://developers.facebook.com/docs/marketing-api/ad-rules/overview/evaluation-spec)
- [Global] A schedule-based rule can be run on demand with a POST to its execute endpoint, with results read from its execution history — [Meta: ad rules API calls](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-rules/guides/api-calls)
- [Global] The Ads Insights API returns campaign, ad set and ad metrics (engagement, conversions, etc.) and is the data source for reporting — [Meta: adgroup insights](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/adgroup/insights)
- [Global] Meta documents an "Ads MCP server" under "Ads AI connectors", with a tools page and a rules best-practices page aimed at managing rules across many accounts. The tool list could not be fetched (the page only links to an llms.txt index) — [Meta Ads MCP server tools](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-tools); [Rules best practices](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-rules-best-practices)

**Third-party tools (pricing differs by source; most sources are competitors)**
- [Global] Bïrch (formerly Revealbot): cross-platform rules for Meta, Google, TikTok and Snapchat. The entry "Essential" plan is cited at $49/mo for reports and alerts *without* rules; another source says "from ~$99/mo" — [Madgicx Bïrch review](https://madgicx.com/blog/birch-review); [Superscale](https://superscale.ai/alternatives/revealbot)
- [Global] Madgicx: Meta-focused, with ready-made and custom rules in every plan. Price is cited as $99/mo on G2 and "from $45/mo" on Madgicx's own page — [G2](https://g2.com/compare/revealbot-birch-vs-madgicx); [Madgicx compare](https://madgicx.com/compare/adscale-vs-smartly-io)
- [Global] AdEspresso (Hootsuite): from $49/mo, entry plan capped at $1,000 monthly ad spend, 14-day trial. Its automation is described as weaker than a full rule engine — [Madgicx: AdEspresso alternatives](https://madgicx.com/blog/best-adespresso-alternatives)
- [Global] Smartly.io: enterprise creative and media automation with no public pricing (its pricing page returned 404 in Oct and Nov 2026). G2 average implementation time is 2 months. "Six-figure annual contracts" is an unverified estimate — [Rework](https://resources.rework.com/tools/advertising/best-smartly-io-alternatives); [G2](https://www.g2.com/compare/revealbot-birch-vs-smartly)

**Ads on Threads (status 2026)**
- [Global] Threads ads began testing in the US and Japan in Jan 2025, opened to global advertisers in April 2025, and on Jan 21, 2026 Meta announced ads for all users worldwide. Rollout began the week of Jan 26, 2026, is gradual ("may take months"), and initial ad load stays "low" — [TechCrunch](https://techcrunch.com/2026/01/21/threads-rolls-out-ads-to-all-users-worldwide); [Search Engine Land](https://searchengineland.com/meta-expands-threads-ads-to-all-users-globally-467786)
- [Global] Advertisers add Threads through Advantage+ placements or manual placement selection. Formats are image, video (including 4:5) and carousel. Threads has an AI-based inventory filter for brand safety — [Social Media Today](https://www.socialmediatoday.com/news/threads-ads-expanded-to-all-meta-advertisers/746072/); [B&T](https://www.bandt.com.au/meta-sends-threads-advertising-global-adds-new-formats/)
- [Global] Threads user counts differ: 320M+ MAU in some reports and 400M+ in others — [heise](https://heise.de/-11149706); [Dataconomy](https://dataconomy.com/2026/01/22/meta-launches-global-threads-ads-on-400m-users/)

### Inferences
- The automatable core of agency paid-social work is: (a) draft campaign structures from a brief, (b) generate creative variants, (c) run Creative Testing setups, (d) rules for pause, scale and budget shifts (the Ad Rules Engine or own logic on the Insights API), (e) scheduled reports. Strategy, creative judgement and client communication stay human.
- Trigger-based rules exist only in the API, so a product can offer automation that the Ads Manager UI cannot.
- Threads needs no separate workflow. It is a placement toggle in the same Meta campaigns, so tools can treat it as a placement-breakdown dimension.
- The boost-vs-campaign decision can be written as a rule: engagement or reach goal on an already-good post → boost; conversion, lead or sales goal, detailed targeting or testing → Ads Manager campaign.

### Gaps
- No primary source was found for a typical agency optimization cadence (daily checks, weekly creative refresh, monthly reports); only vendor blogs imply it. Korean agency cadence is also unsourced.
- The tool list and access requirements of the Ads MCP server were not retrievable.
- No Korean source on Meta ad operations (local CPM levels, Korean agency tool use) was found.
- No later-2026 data on Threads ad performance or ad load.

Correction (2026-12-13): the Ads MCP gap above was answered later; the text is left as it was at research time. Meta's overview groups the tools into seven categories: reporting and insights; creating and managing campaigns, ad sets and ads; catalogs; signals; troubleshooting; A/B tests and conversion lift studies; activity history. Managing other people's ad accounts needs Advanced Access to `ads_mcp_management`, and the server does not cover organic posting. Sources: [Ads MCP overview](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview), [Meta blog, 2026-07-16](https://developers.facebook.com/blog/post/2026/07/16/meta-ads-mcp-server/). Details: `docs/research/notes/feature_references.md`.

## 2. Influencer marketing: discovery, vetting, outreach, contracts, approval, disclosure, tracking, payment, reporting

### Takeaway
[Global] Most brands run influencer marketing in-house (66%). Discovery and vetting is the most outsourced step. Tracking relies mostly on promo codes and affiliate links. Partnership ads (formerly branded content ads) are the standard way to put paid spend behind creator content. Disclosure is a legal duty in both the US (FTC: "clear and conspicuous", "unavoidable") and Korea (공정위 추천·보증 심사지침: title or first line, Korean wording, AI virtual-human labelling since June 1, 2026).

### Cited Findings
**Operating model and workflow (IMH 2026 survey of 600+ marketers, published May 4, 2026)** — [Influencer Marketing Hub Benchmark Report 2026](https://influencermarketinghub.com/influencer-marketing-benchmark-report/)
- [Global] 66.33% run influencer marketing fully in-house, 10.71% hybrid, 10.71% agency only.
- [Global] Most-outsourced functions: creator discovery and vetting (19.44%), content production (15.28%). Reporting and analytics is the least outsourced (6.9%).
- [Global] Tracking methods: promo or discount codes 45.9%, affiliate links 26.0%, native shop features 25.0%.
- [Global] AI use: creator discovery 36.67%, content generation 21.11%, brief development 13.89%, reporting 10.56%, fraud detection 7.22%.
- [Global] Fake or bot followers make up 56.5% of reported fraud or quality issues. Rising creator costs are the top challenge (35.4%).
- [Global] Whitelisting ranks in the top 3 formats for only 5% of respondents (long-form video 83%, short-form 80%, live shopping 62%, UGC ads 31%).
- [Global] 87.49% expect budgets to rise. 65.9% expect payback within 1 month.

**Discovery and vetting tools (competitor-authored data; treat prices as indicative)**
- [Global] Modash: database of 380M+ creators, a free Instagram fake-follower checker with no signup, plans cited at $199, $299 or $399/mo depending on source (Lite $399/mo for 50 active creators, 30-day trial). Modash has also added affiliate links and automated commission payouts — [HypeAuditor comparison](https://hypeauditor.com/compare/modash-alternatives/); [Modash blog](https://modash.io/blog/influencer-analysis-tools); [G2](https://www.g2.com/compare/creatoriq-vs-modash)
- [Global] Upfluence: no public pricing (G2 edition cited at $478/mo; another source says ~$800+/mo). The authenticity signals are undocumented, per a competitor — [Modash: HypeAuditor vs Upfluence](https://www.modash.io/blog/hypeauditor-vs-upfluence); [HypeAuditor](https://hypeauditor.com/compare/modash-alternatives/)
- [Global] CreatorIQ: enterprise brand-safety and governance positioning, demo-only pricing, estimated from ~$36k/yr or $2,500+/mo — [iqfluence](https://iqfluence.io/public/blog/influencer-vetting-tools); [Influencer Hero](https://www.influencer-hero.com/blogs/top-11-modash-alternatives-for-effective-influencer-marketing-pricing-reviews-old)

**Paid amplification: partnership ads (whitelisting)**
- [Global] Branded content ads were renamed Partnership Ads. They run in Ads Manager under the creator's identity, with permission given through a partnership ad code or post-level permission — [Instagram Business blog](https://business.instagram.com/blog/partnershipsads); [Instagram Creators](https://creators.instagram.com/earn-money/partnership-ads)
- [Global] The ad-code method suits one-off tests. Traditional whitelisting needs Business Manager access and formal agreements, which take longer to set up — [Archive](https://archive.com/blog/instagram-partnership-ads)
- [Global] Partnership ads can be created, and existing creator posts boosted, through the Marketing API — [Meta: partnership ads creation](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ads-creation); [Meta dev blog, Mar 2025](https://developers.facebook.com/blog/post/2025/03/25/instagram-partnership-ads/)

**Disclosure — US (FTC)**
- [US] The FTC finalized revised Endorsement Guides on June 29, 2023, the first full revision since 2009. Disclosure must be "clear and conspicuous" and, on social media, "unavoidable" (a label hidden behind "more" fails). Platform disclosure tools may not be enough on their own — [FTC endorsements, influencers & reviews](https://www.ftc.gov/business-guidance/advertising-marketing/endorsements-influencers-reviews); [Perkins Coie](https://perkinscoie.com/en/news-insights/ftc-finalizes-updated-guidance-for-influencer-and-consumer-review-programs.html)
- [US] The Consumer Reviews and Testimonials Rule (finalized 2024) allows civil penalties for fake reviews, bought reviews, insider reviews and fake social indicators. The figure is cited as $51,744 per violation (inflation-adjusted; verify the current amount) — [FTC Rule Q&A](https://www.ftc.gov/business-guidance/resources/consumer-reviews-testimonials-rule-questions-answers); [McDermott](https://www.mcdermottlaw.com/insights/federal-trade-commission-proposes-stiff-penalties-for-fake-reviews-sets-sights-on-social-media-influencers/)

**Disclosure — Korea (공정위 추천·보증 심사지침, "뒷광고")**
- [Korea] The 2020 revision (effective Sept 1, 2020) set disclosure methods per medium type (text, photo, video, live). The label goes in the blog or YouTube title, the first line of a Facebook or Instagram caption, or on the Instagram photo and first hashtag. Past 뒷광고 posts are also subject to sanctions — [Law Times](https://www.lawtimes.co.kr/news/articleView.html?idxno=164043); [MTN](https://news.mtn.co.kr/news-detail/2020083109433011707)
- [Korea] English-only labels such as "AD", "PR", "Sponsor" or "Collaboration" are given as examples of inadequate disclosure. The economic relationship (money, discount, free product) must be stated clearly in Korean — [찾기쉬운 생활법령정보](https://www.easylaw.go.kr/CSA/template/hwp/csm/1575/2-3-1-5/parsed/content.view.html)
- [Korea] The revised guidebook (distributed Dec 2, 2025) adds: blog posts must disclose in the title or opening; future or conditional rewards (e.g. contest entries, "best review" prizes) still require disclosure; employment or family ties count as economic interest; there are 4 principles (접근성·인식가능성·명확성·언어 동일성); and 25 Q&A cases — [아주경제](https://www.ajunews.com/view/20251202085042877)
- [Korea] A revision effective June 1, 2026 adds AI-based virtual humans as endorsers. Posts must state both that they are ads and that a virtual human is involved. In text media the label goes in the title or opening ("가상인물 포함"). In video or photo media a "가상인물" label must stay next to the figure while it appears. Fake first-person experience claims remain deceptive advertising — [대한민국 정책브리핑](https://www.korea.kr/news/policyNewsView.do?newsId=148969359)
- [Korea] The guideline is not itself binding law, but it is the standard for judging unfair advertising under 표시광고법 Art. 3 — [Law Times](https://www.lawtimes.co.kr/news/articleView.html?idxno=222498)

### Inferences
- Steps that can be automated: discovery and filtering (via a data vendor API), fake-follower checks, outreach templates and sequencing, brief generation, disclosure checks before approval (Korean label present in the first line or title, not English-only, "가상인물" present when AI is used), code and UTM generation, partnership-ad code collection, and report aggregation. Negotiation and final creative approval look human-in-the-loop.
- A Korean disclosure linter is a concrete, rule-based feature backed by clear published criteria.

### Gaps
- No primary sources were found for standard contract and brief templates, usage-rights terms, or payment workflows (net terms, escrow). IMH 2026 does not cover payment models or EMV methods.
- Instagram Creator Marketplace status in 2026 was not researched due to the tool-call budget.
- Korean sanction levels (과징금) for 뒷광고 were not confirmed from a primary source.

## 3. Korean 체험단 / 인스타 시딩 ecosystem and costs

### Takeaway
[Korea] 체험단 platforms (리뷰노트, 레뷰, 강남맛집, 디너의여왕 and others) match local businesses with mostly blog and Instagram reviewers who get the product or visit for free. Instagram seeding agencies price per creator, and the price depends more and more on average views rather than follower count. Public price data comes almost entirely from agency gig listings and blogs, so it is anecdotal.

### Cited Findings
- [Korea] 리뷰노트 markets itself as letting advertisers recruit 체험단 for free and offer sponsorships to influencers, with campaign management, review collection and blog-rank checks in one place — [App Store: 리뷰노트](https://apps.apple.com/us/app/id6478379551)
- [Korea] Reviewer-side view (a single blogger's opinion): 리뷰노트 is now the "#1" platform and selects by grade (일반~프리미어). 레뷰 favours long-time users. 레뷰 and 디너의여왕 often require video. 강남맛집 used to rival 레뷰 but has declined — [tali.kr](https://tali.kr/restaurant-reviewer)
- [Korea] Third-party apps (바이럴메이커) manage reviewers' schedules across 레뷰, 리뷰노트 and 디너의여왕, which shows how fragmented the market is — [App Store: 바이럴메이커](https://apps.apple.com/us/app/%EB%B0%94%EC%9D%B4%EB%9F%B4%EB%A9%94%EC%9D%B4%EC%BB%A4-%EC%B2%B4%ED%97%98%EB%8B%A8-%ED%98%91%EC%B0%AC-%EB%A6%AC%EB%B7%B0/id6737120866?l=ko)
- [Korea] 체험단 agency cost examples: recruiting agencies charge per month for ~30 reviewers, estimated at ₩1.2–1.5M per year (small-business blog). A 크몽 gig offers 5 platform reviews for ₩50,000 and 10 visit-type 체험단 reviews for ₩100,000. Product and service costs given to reviewers are paid by the advertiser on top — [i-boss](https://www.i-boss.co.kr/ab-6141-63271); [kmong 508801](https://kmong.com/gig/508801); [kmong 808635](https://kmong.com/gig/808635)
- [Korea] Typical 체험단 agency process: choose delivery-type (배송형) or visit-type (방문형) → recruit → send a guide → reviewers post → results report — [kmong 808635](https://kmong.com/gig/808635)
- [Korea] Instagram influencer agency pricing example: basic ₩700k+/creator, budget tier ₩350–700k/creator, group-buy (공동구매, CPA) ₩5M+ for 3 creators, minimum 3 creators, prices vary by category — [kmong 710149](https://kmong.com/gig/710149)
- [Korea] Seeding gigs price by tier (≤10k followers vs ≥50k), with celebrity or mega creators negotiated separately — [kmong 696695](https://kmong.com/gig/696695); [kmong 756065](https://kmong.com/gig/756065)
- [Korea] A Nov 2026 summary by the platform 뮤즈바이: Instagram short-form cost per creator ranged from ₩100k to over ₩1M and tracked average views more than followers — [i-boss](https://www.i-boss.co.kr/ab-6141-73310)
- [Korea] Budget for the product's manufacturing cost (not retail price), and account for agency fees and management overhead as indirect costs — [openads](https://openads.co.kr/content/contentDetail?contsId=18382)
- [Korea] A DIY Instagram seeding guide (imweb) describes how small brands run seeding themselves — [imweb blog](https://imweb.me/blog?idx=379)

### Inferences
- The Korean 체험단 workflow (recruit → select by grade → guide → post deadline → collect URLs → check disclosure and ranking → report) is heavily operational and repetitive, which makes it a strong automation candidate. Fragmentation across platforms suggests value in aggregation and tracking.
- Pricing based on views instead of followers means a product should pull per-creator average views (Reels) during vetting.

### Gaps
- No official advertiser fees found for 레뷰, 강남맛집, 디너의여왕 or 핏플. 피처링 (Featuring) product and pricing details were not retrieved. These need direct checks on each platform's advertiser page.
- No neutral market-wide survey of Korean seeding costs; all figures are single-vendor listings.

## 4. KPIs and benchmarks

### Takeaway
[Global] Paid social is judged on CPM, CPC, CTR, CPA and ROAS. Influencer work is judged mainly on awareness and engagement, with lower-funnel measures via codes and links. Public benchmarks differ widely by source, industry and placement, so treat them as rough reference points, not targets.

### Cited Findings
- [Global] Instagram Feed CPC ~$3.35, Stories ~$1.83. Instagram CPM ~$6.25–$7.68 (Facebook ~$7.47). Feed CTR 0.22–0.88%, Stories 0.33–0.54%. ROAS 3–5 is called healthy — [WebFX](https://www.webfx.com/blog/social-media/meta-benchmarks/)
- [Global] Conflicting numbers: Instagram CPM $6–$10, CPC $0.40–$1.80, CPA $15–$60 for most e-commerce, US CPM ~$23 (TopGrowth) vs US CPM ~$13.05 and CTR ~1.05% for Q1–Q2 2026 (AdRiseLab via Creatify). Meta publishes no universal average — [TopGrowth](https://topgrowthmarketing.com/?p=44251); [Creatify](https://creatify.ai/fr/blog/what-is-a-good-cpc-cpm-and-ctr-for-meta-ads)
- [Global] Facebook median ROAS by industry (possibly older data): apparel 2.26, beauty 1.53 — [Triple Whale](https://triplewhale.com/blog/facebook-ads-benchmarks)
- [Global] Industry benchmark reports for 2026 also exist from WordStream (PDF, Sept 2026) and Lebesgue (by industry and AOV) — [WordStream 2026](https://www.wordstream.com/blog/facebook-ads-benchmarks-2026); [Lebesgue](https://lebesgue.io/facebook-ads/meta-ads-benchmarks-by-industry-and-aov)
- [Global] Influencer KPI priorities (brands raising budgets 50%+): awareness 89%, engagement 51%, content quality 39%, conversions 35%, attributable revenue 25%, web traffic 20% — [IMH 2026](https://influencermarketinghub.com/influencer-marketing-benchmark-report/)
- [Global] Engagement rate falls as follower count rises (analysis of 100k+ posts) — [The Social Cat](https://thesocialcat.com/blog/influencer-marketing/influencer-marketing-report)
- [Global] Instagram brand-post engagement averaged 0.48% in 2025, and Rival IQ's all-industry median was 0.30%. Reels ~0.45% vs TikTok ~2.60% in 2026 (figures aggregated by Colorlib; denominators differ) — [Colorlib](https://colorlib.com/wp/instagram-engagement-rate/)
- [Global] IMH 2026 creator cost: under $500 per piece for ~80% of UGC, ~55% of nano and ~45.5% of micro responses — [IMH 2026](https://influencermarketinghub.com/influencer-marketing-benchmark-report/)

### Inferences
- A product should compute these KPIs from raw Insights and creator data and compare them against the client's own history rather than public averages, given how much the benchmarks disagree.

### Gaps
- No reliable EMV (earned media value) methodology or benchmark was found. EMV formulas are vendor-specific.
- No Korean-specific Meta CPM, CPC or ROAS benchmarks, and no Korean influencer engagement benchmarks, were found.
