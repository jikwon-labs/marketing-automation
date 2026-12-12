# Social media agencies: KPIs, reporting, and AI adoption (as of Dec 2026)

Research date: 2026-12-07. Each claim links to its source. Many figures come from vendors that sell social or reporting tools, and these are flagged. Figures from before 2025 are also flagged.

## 1. KPIs agencies report for Instagram and Threads, and how Meta's metric changes affected reporting

### Takeaway
Instagram reporting now centers on views (which replaced impressions and plays), reach, interactions (likes, comments, saves, shares, reposts), profile visits/activity, follows, and Reels watch time. Threads has a thinner set: views, likes, replies, reposts, quotes, clicks, followers, and demographics. Because views count repeat plays, the impression-to-views switch broke year-over-year comparisons and lowered per-impression engagement rates. Engagement-rate formulas also differ a lot between vendors, so no single "standard" exists.

### Cited Findings
**Instagram metrics available via the API (what tools can actually report)**
- Media insights include `comments`, `likes`, `saved`, `shares`, `reposts`, `total_interactions`, `reach`, `views`, `crossposted_views`, `facebook_views`, `follows`, `profile_visits`, `profile_activity` (with action_type breakdown), `link_clicks` (Stories only), `navigation`, `ig_reels_avg_watch_time`, `ig_reels_video_view_total_time`, and `reels_skip_rate`. Several are marked "in development." — [Meta Instagram Media Insights reference](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights/)
- API limits: data can lag up to 48 hours and is kept for up to 2 years. `likes`, `comments`, `views`, and `total_interactions` exclude ad interactions (organic only). There are no insights for media inside an album. Story metrics last only 24 hours unless captured by webhook. Stories with values under 5 return an error. — [Meta Instagram Media Insights reference](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights/)
- `impressions` is deprecated for media created after July 2, 2024. — [Meta Instagram Media Insights reference](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights/)

**The impressions/plays to views transition (2024-2025)**
- Third-party tools mostly rolled the change out in March-April 2025. Agorapulse: "from April 15th, 2025, Views will replace Impressions in all Instagram reports for Instagram content from January 2025 onward." — [Agorapulse help](https://support.agorapulse.com/en/articles/10749883-instagram-metrics-deprecation-apr-2025); see also [Sprout Social support, March 2025](https://support.sproutsocial.com/hc/en-us/articles/35294459755533-Important-Update-Changes-to-Instagram-Metrics-in-Sprout-March-2025), [Supermetrics field changes, Mar 25 2025](https://docs.supermetrics.com/docs/instagram-insights-field-changes-march-25-2025.md)
- Views count repeat views, so they can run higher than impressions, and "Engagement Rate per Impression" is expected to fall. — [Sked Social help](https://help.skedsocial.com/updates-to-instagram-metrics-april-2025); [SocialPilot](https://www.socialpilot.co/instagram-marketing/instagram-views-metrics-changes)
- Impressions are gone from Instagram Insights but remain in Meta Ads Manager. Sprout folds Instagram Views into its cross-network "Impressions" metric. — [Sprout Social: Instagram impressions](https://sproutsocial.com/insights/instagram-impressions/); [Sprout support](https://support.sproutsocial.com/hc/en-us/articles/35294459755533-Important-Update-Changes-to-Instagram-Metrics-in-Sprout-March-2025)
- Meta's API no longer serves impressions and limits view history, so some earlier periods have no comparable data. — [Metricool help](https://help.metricool.com/en/article/instagram-replaces-impressions-with-views-what-you-need-to-know-ustr2f). One Metricool page dates the API change to April 2024, which conflicts with the April 2025 dates elsewhere. The Meta API reference (July 2024 deprecation for new media) suggests a phased change.
- Benchmark effect: Socialinsider's average views per Instagram post rose 29% YoY (2,635 to 3,403), and it notes this may partly reflect the counting change. — [Socialinsider benchmarks](https://www.socialinsider.io/social-media-benchmarks)

**Threads metrics**
- The Threads Insights API exposes `views`, `likes`, `replies`, `reposts`, `quotes`, `clicks`, `followers_count`, and `follower_demographics` (by country, city, age, or gender; needs 100+ followers; cannot be filtered by date range). Nested replies are not counted, and `replies` counts only top-level replies. It requires the `threads_manage_insights` permission. — [Threads Insights API](https://developers.facebook.com/docs/threads/insights/)
- Threads added better content-performance metrics for creators in July 2025. Headline only, not fetched in detail. — [TechCrunch, 2025-07-22](https://techcrunch.com/2025/07/22/threads-adds-improved-content-performance-metrics-for-creators)
- The Threads publishing/insights API launched June 2024. — [Meta developers blog, 2024-06-18](https://developers.facebook.com/blog/post/2024/06/18/the-threads-api-is-finally-here/)

**Engagement-rate formulas in use (they differ)**
- Socialinsider: (likes + comments) / followers x 100, averaged per post. — [Socialinsider](https://www.socialinsider.io/social-media-benchmarks)
- Buffer: engagements / reach (unique accounts). Instagram engagements = likes, comments, shares, and saves where available. Uses impressions/views when reach is missing. — [Buffer 2026](https://buffer.com/resources/state-of-social-media-engagement-2026/)
- Dash Social: follower-based for overall Instagram, but views-based for Reels, so its figures can't be compared directly with the others. — [Dash Social H1 2026 Instagram PDF](https://pages.dashsocial.com/hubfs/social-media-benchmark/2026/H1/instagram.pdf); [Dash Social Reels blog](https://www.dashsocial.com/blog/instagram-reels-performance-benchmarks)
- Hootsuite calls a "good" engagement rate 1-5%, "but context is everything." — [Hootsuite](https://blog.hootsuite.com/average-engagement-rate/amp/)

**Monthly report KPI hierarchy (agency guidance)**
- The monthly client report should lead with website traffic from social, lead-form completions, and campaign conversions. Reach, engagement, and follower growth are "supporting" metrics, framed as the mechanism behind outcomes. Vendor guide, likely July 2026. — [SocialPilot](https://www.socialpilot.co/strategy/social-media-agency-client-reporting)
- Sprout Social's AI Assist is positioned around "customer intelligence" (what people say about the brand and how they feel), which is the sentiment/listening layer. — [Genesys Growth comparison](https://genesysgrowth.com/blog/hootsuite-owlywriter-vs-buffer-ai-vs-sprout-social-ai) (secondary)

### Inferences
- A reporting product has to normalize formulas and state which one it uses, such as ER by followers, by reach, or by views. Otherwise client-facing comparisons with benchmarks are misleading.
- Any year-over-year Instagram comparison spanning 2024 to 2025 needs a "metric definition changed" note. Automating that note is a small but real value-add.
- Threads lacks saves, shares, and profile-visit metrics in the API, so Threads reports will be thinner and lean on views, replies, reposts, and quotes.
- Story link clicks are available via the API, but feed/Reels link clicks are not (the API has no feed-post link field). Instagram-to-site traffic must come from UTM/GA4.

### Gaps
- I found no primary 2025-2026 survey listing which KPIs agencies actually put in client reports (share of voice and sentiment adoption rates in particular).
- I did not verify a Threads `shares` metric. Some third-party tools list it, but the official reference I saw doesn't.

Correction (2026-12-13): Meta's official Threads sample app requests a `shares` field in its insights call ([fbsamples/threads_api](https://github.com/fbsamples/threads_api) `src/index.js:67`, code evidence). So the Inferences line above that says Threads lacks shares, and the gap on `shares`, are out of date; the text is left as it was at research time. Details: `docs/research/notes/feature_references.md`.

## 2. Report structure, cadence, white-label, and time spent

### Takeaway
Monthly is the dominant client-reporting cadence, with weekly and quarterly far behind. Agency guidance splits work into a weekly internal pulse, a monthly narrative of business impact, and a quarterly strategic review with recommendations. The main time cost is the manual data pull, not the writing. Hard, independent data on hours per report is scarce.

### Cited Findings
- Databox survey of 241 agencies: about 46% report to clients monthly, about 18% quarterly, and about 14% weekly. Approximate figures, as relayed by SocialPilot. — [SocialPilot](https://www.socialpilot.co/strategy/social-media-agency-client-reporting), citing [Databox](https://databox.com/state-of-agency-client-collaboration)
- Recommended structure (vendor guide):
  - **Weekly pulse:** internal, for active campaigns only. Post-level performance, ad pacing, real-time engagement. One page. About 15-30 minutes to build.
  - **Monthly:** narrative with visuals. Each section covers what changed, the decision it drove, and the result. About 1-2 hours.
  - **Quarterly:** goals versus actual, learnings including failures, and next-quarter targets and recommendations. Presented live. About 3-4 hours.
  - The time estimates are the vendor's own, and the guide names the manual data pull as the main time cost. — [SocialPilot](https://www.socialpilot.co/strategy/social-media-agency-client-reporting)
- Agorapulse, citing CallRail's agency outlook report, says "some 56 hours per week are spent for reporting." Unclear whether per agency. Unverified against the original. — [Agorapulse](https://www.agorapulse.com/blog/agencies/client-reporting/)
- Anecdotes: one agency blogger used to spend about 3 hours per client per monthly report. A Reddit agency owner estimates 18-24 hours/month for 12 clients. — [SocialPilot white-label post](https://www.socialpilot.co/blog/white-label-social-media-reporting)
- White-label reporting pricing (vendor comparison table, verify on vendor sites): SocialPilot Premium $85/mo (annual); DashThis Professional (10 dashboards) $159/mo; AgencyAnalytics Agency $239/mo; Sendible White Label $240/mo. — [SocialPilot](https://www.socialpilot.co/blog/white-label-social-media-reporting)
- White-label means the agency's logo, colors, and (on some plans) a custom domain. — [AgencyAnalytics](https://agencyanalytics.com/p/social-media-reporting-trial)
- Only 52% of senior marketing leaders can prove marketing's value and get credit for it. Gartner, Sept 2024, older figure. — cited in [SocialPilot](https://www.socialpilot.co/strategy/social-media-agency-client-reporting)

### Inferences
- The automatable core is the data pull, metric normalization, and the first draft of the "what changed, why, what next" narrative. The quarterly strategic recommendation and live presentation stay human-led.
- At about 1.5-3 hours per client per month, a 10-20-client agency spends roughly 15-60 hours/month on reporting. This is a rough range from the anecdotes and vendor estimates above, not a measured figure.

### Gaps
- No independent survey found on hours per report or the share of agencies using white-label tools.
- No Korean data found on agency report cadence or format.

## 3. Engagement-rate benchmarks (Instagram and Threads)

### Takeaway
Follower-based Instagram benchmarks cluster at about 0.3-0.5% and are declining. Reach-based figures run about 5.5%, and Threads about 3.6%. Carousels lead engagement per reach on Instagram, while video leads on Threads. Threads benchmarks are scarce and inconsistent, and Socialinsider doesn't cover Threads.

### Cited Findings
- **Rival IQ 2026 report (2025 data):** all-industry Instagram median 0.30%, down 17% YoY. Higher Education and Sports lead, Retail and Beauty near the bottom. Secondary source; I did not fetch the original. — [Colorlib](https://colorlib.com/wp/instagram-engagement-rate/)
- **Socialinsider (2025 data presented as 2026):** Instagram ER by followers 0.48% (2024: 0.50%), Q3 2026 at 0.45%. Per-post averages: likes 335 (-15%), comments 20 (-20%), shares 45 (+12%), views 3,403 (+29%). About 20 posts/month. The methodology text has internal inconsistencies about period and follower range. — [Socialinsider](https://www.socialinsider.io/social-media-benchmarks)
- **Dash Social H1 2026:** Instagram overall about 0.4% (follower basis). Reels 2.7% (views basis), "nearly double" carousels. — [Dash Social PDF](https://pages.dashsocial.com/hubfs/social-media-benchmark/2026/H1/instagram.pdf); [Dash Social blog](https://www.dashsocial.com/blog/instagram-reels-performance-benchmarks)
- **Buffer, State of Social Media Engagement 2026** (52M+ posts, 2025 data, reach basis):
  - Platform medians: Instagram about 5.46% (2024: about 7.3%, -26%); Threads about 3.6% (2024: about 4.4%, -18%); LinkedIn about 6.1%; Facebook about 5.6%; TikTok about 4.5%; X about 2.8%.
  - Instagram formats: carousels 6.90%, images 4.44%, Reels 3.31%.
  - Threads formats: video 5.55%, images 4.55%, text 2.79%, links 2.34%.
  - Source: [Buffer, 2026-03-05](https://buffer.com/resources/state-of-social-media-engagement-2026/)
- **Other Threads figures (vary widely):** Sprout about 3.8-4.5% median by account size ([Sprout Social Threads stats](https://sproutsocial.com/insights/threads-statistics/), via search snippet). WebFX 4.51% (agency compilation, [WebFX](https://webfx.com/blog/social-media/threads-marketing-benchmarks)). inBeat 6.25% median ([Click-Vision](https://click-vision.com/threads-marketing-statistics), secondary).
- Socialinsider's 2026 benchmark covers TikTok, Instagram, Facebook, and X (70M posts), not Threads. — [Social Media Today](https://www.socialmediatoday.com/news/2026-social-media-benchmarks-infographic/811179/)
- Hootsuite industry tables show Instagram around 3-4% for several sectors, but with no clear methodology or date. Treat with caution. — [Hootsuite](https://blog.hootsuite.com/social-media-benchmarks/)
- Socialinsider (via Colorlib): profiles with 1K-5K followers grew audiences 22% in 2025, versus 11.25% for 100K-1M. — [Colorlib](https://colorlib.com/wp/instagram-engagement-rate/)

### Inferences
- A product that benchmarks clients should pick one formula per comparison and use the matching source: Socialinsider or Rival IQ for follower-based figures, Buffer for reach-based ones. Mixing them gives 10x discrepancies.
- Threads is an under-benchmarked platform, so a tool with its own aggregated Threads benchmarks would fill a real gap.

### Gaps
- I did not fetch the industry-level Instagram tables in the original Rival IQ 2026 report.
- No Korean-market Instagram or Threads engagement benchmarks found.

## 4. Attribution: UTM, GA4, Shopify, and limitations

### Takeaway
Agency guidance is to UTM-tag every link, set GA4 goals, and tie GA referral traffic to specific social activity, without inventing attribution percentages. Proving social ROI is still the top unresolved problem: fewer than half of marketing leaders say they can prove it.

### Cited Findings
- Recommended ROI setup: UTM parameters on every link, Google Analytics goals for key actions, a line connecting GA referral traffic to specific social activity, and a warning against made-up attribution percentages. — [SocialPilot](https://www.socialpilot.co/strategy/social-media-agency-client-reporting)
- Emplifi State of Social Media Marketing 2027 (405 marketing leaders, Sept 2026): 87% say AI improved productivity, but fewer than half can confidently prove social media ROI. From the press-release search snippet; full report not fetched. — [Emplifi press release](https://emplifi.io/press/emplifi-state-of-social-media-marketing-2027-press-release/)
- Instagram API organic metrics exclude ad interactions. Link clicks are exposed only for Stories. — [Meta Instagram Media Insights reference](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights/)
- Gartner (2024, older): only 52% of senior marketing leaders can prove marketing's value. — via [SocialPilot](https://www.socialpilot.co/strategy/social-media-agency-client-reporting)

### Inferences
- Automated UTM generation per post, plus a GA4/Shopify join that reports "sessions/orders from social by post or campaign," directly addresses the top pain point (proving ROI). Organic Instagram gives no feed link-click data, so UTM is the only path.

### Gaps
- I didn't find sources on Shopify-specific social attribution practices, Instagram Shopping/checkout attribution, or GA4 modeling limits for social. These were not researched in this session's budget.

## 5. AI adoption in social media and agency work: what is automated, what stays human

### Takeaway
AI use is near-universal among social media professionals: about 75-90% use it daily or several times a week. It is used mainly for ideation, captions, analytics/reporting, and visuals, and more for back-end tasks than for front-end creative or ad buying. Governance is immature, with only about 12% having a clear AI policy. The main brakes are accuracy and hallucinations, originality, brand voice, and consumer backlash against visible "AI slop." No Korean agency-specific survey was found.

### Cited Findings
**Adoption level**
- Hootsuite Social Trends 2026 (6,500+ marketers/social pros): 79% of social media managers use AI daily, and AI is treated as baseline rather than a differentiator. — [Hootsuite research](https://www.hootsuite.com/research/social-trends); [Hootsuite blog](https://blog.hootsuite.com/social-media-trends)
- Metricool State of AI in Social Media 2026 (700+ professionals, Aug 2026):
  - About 3 in 4 use AI day-to-day.
  - 32% use it because a manager or client asked them to.
  - Only 12% have a clear AI policy.
  - About 1 in 7 spends over $100/month on AI tools (+400% YoY).
  - Source: [Metricool](https://metricool.com/social-media-ai-report-2026)
  - A Metricool press release cites 95% using AI and 75% daily. This may be a different edition and conflicts with the "3 in 4" framing. — [Metricool press release](https://metricool.com/press-release-state-of-ai-in-social-media-study/)
- Sociality 2026 report (Jan 2026; 59% agency respondents; sample size not stated, likely very small at about 39 judging by the percentages):
  - Frequency: 64.1% daily, 25.6% several times a week.
  - Tasks: content ideation/trend research 59.5%, analytics and reporting 59.5%, captions 45.9%, visuals/video 40.5%, automation/optimization 10.8%.
  - Concerns: originality 61.1%, accuracy 50%, brand voice consistency 30.6%, disclosure 19.4%.
  - Implementation challenges: hallucinations 50%, prompt skills 35.3%, governance 26.5%.
  - Benefits: time savings 71.1%, faster reporting 23.7%.
  - Source: [Sociality](https://sociality.io/blog/ai-in-social-media-marketing-report/)
- Digiday+ Research (Q1 2026, 100+ marketers): 49% use AI in social campaigns, 42% in retail media, with skepticism toward AI ad buying. — [Digiday](https://digiday.com/media-buying/marketers-ai-for-social-retail-media-skepticism-in-ai-ad-buying/)
- MiQ/Censuswide (Sept 2025): 40% of marketers use AI for social media management (the top use case). Users favor back-end automation, scheduling, and analytics over creative generation. — [eMarketer](https://www.emarketer.com/content/ai-powers-back-end-of-digital-marketing-more-than-front-end)
- Emplifi 2026 report (564 marketers, Sept 2025): 82% say AI increases productivity, but 47% call the increase moderate and only 35% report significant gains. — [City AM](https://www.cityam.com/emplifi-reveals-82-of-marketers-agree-ai-is-increasing-productivity-but-47-say-the-increase-is-moderate/embed); [Social Media Today](https://www.socialmediatoday.com/news/emplifi-state-of-social-media-marketing-report-2026-ai-ugc/804806/); Korean coverage at [Daum](https://v.daum.net/v/fszTU3YCAT)
- Sprout Social Index 2025: surveyed 4,000+ consumers, 900 social practitioners, and 300 marketing leaders. — [Sprout Social Index](https://sproutsocial.com/insights/index/). An aggregator claims "71% rely on AI for at least 50% of social content output" from a Sprout index. Unverified, do not use without checking. — [amraandelma](https://www.amraandelma.com/ai-social-media-management-statistics/)

**Why some work stays human (brand voice, trust, audience backlash)**
- Hootsuite 2026: more than 30% of consumers say they are less likely to choose a brand whose ads are visibly AI-generated. Audiences reject "slop" more than AI itself. — [Hootsuite blog](https://blog.hootsuite.com/social-media-trends)
- Sprout 2026 Content Strategy Report: consumers want human-generated content to be brands' top priority, while marketers name AI-generated content as a top investment area. — [eMarketer](https://www.emarketer.com/content/marketers-genai-spend-clashes-social-media-users-priorities)
- Sprout pulse survey: 56% see AI slop often or very often. — [Sprout Social](https://sproutsocial.com/insights/social-futures/). 88% say AI video tools eroded trust in news on social. — [Sprout press](https://sproutsocial.com/insights/press/social-media-is-now-the-top-source-for-breaking-news-new-sprout-social-research-finds/)
- eMarketer: hiding AI use is brands' "biggest social media sin." Headline only. — [eMarketer](https://www.emarketer.com/content/hiding-ai-use-brands--biggest-social-media-sin)

**Korean and Asian data**
- No Korea-specific survey of SNS agencies' AI use was found in 2025-2026 searches.
- Japan (closest regional proxy): survey of 132 SNS marketers, run Dec 2024 (older). 46.2% use generative AI several times a week, 22.7% daily. Uses: ideation 49.6%, proofreading 42.1%, image generation 35.5%. — [Web Tan (Impress)](https://webtan.impress.co.jp/n/2025/01/23/48527)

### Inferences
- Reporting and analytics is already a top AI use (about 60% in Sociality), but "faster reporting" is cited as a benefit by only about 24%. That suggests current tools don't yet deliver much reporting automation, which is a gap for a product.
- The human-retained layer is final brand-voice approval, client-facing strategy, crisis replies, and anything that risks visible "AI slop." A product should keep an approval gate and not auto-publish by default.
- The governance gap (12% with a policy) points to demand for audit trails, approval logs, and AI-use disclosure tracking.

### Gaps
- No primary agency-only survey quantifying which tasks agencies refuse to automate.
- Did not access the full Sprout Social Index 2026, the Hootsuite 2026 report body, or HubSpot State of Marketing 2026 (gated or not fetched).
- No Korean survey data (sources such as KOBACO or the Korea Federation of Advertising Associations were not found online in this pass).

## 6. AI inside SMM tools, AI-native agents and startups, and Meta's own AI tools

### Takeaway
Incumbents have bolted AI onto captioning, repurposing, and listening (Hootsuite OwlyWriter, Sprout AI Assist, Buffer AI Assistant). A long tail of cheap API/MCP-first publishing tools (median about $29/mo) now lets external AI agents post autonomously. Meta itself aims to automate ad creation and targeting end-to-end (target end-2026), which squeezes paid-creative agency work. Traction data for AI-native startups is largely unavailable.

### Cited Findings
**Incumbent AI features** (secondary comparison blogs; verify on vendor sites)
- Hootsuite OwlyWriter AI: platform-optimized captions, repurposing top posts, AI content calendar. Entry price about $99/mo, called "5-10x pricier than Buffer" for similar channel count.
- Sprout AI Assist: oriented to customer intelligence and sentiment. Professional plan and above. From about $199/seat.
- Buffer AI Assistant: caption variations, rephrasing, hashtags. About $5-6/channel. Launch date disputed (2024 vs late 2025).
- Later: positioned for visual Reels/TikTok planning. AI details not found.
- Sources: [Genesys Growth](https://genesysgrowth.com/blog/hootsuite-owlywriter-vs-buffer-ai-vs-sprout-social-ai); [DEV Community](https://dev.to/techsifted/best-ai-tools-for-social-media-management-in-2026-tested-for-real-teams-5bl3); [Searchlab](https://searchlab.nl/en/compare/hootsuite-vs-buffer-vs-sprout-social)

**Agent-ready publishing landscape** (Blotato study, checked 7 Oct 2026; Blotato sells a competing API/MCP, so it has a conflict of interest)
- Of 53 self-serve tools, 36 let an agent publish autonomously via API/MCP.
- Agorapulse and Sprout Social create drafts only. Predis.ai creates content but doesn't post. Sociality.io's MCP is read-only.
- Later, Loomly, SocialBee, Sendible, and others have no documented publishing API/MCP.
- Median price $29/mo for a 9-account, 270-posts/month job. Examples: Post for Me $10, Blotato $29, Metricool $35 ($77 for API), Buffer $54, ContentStudio $69, Ayrshare $149.
- None of 19 comparable tools charge extra for MCP.
- Source: [Blotato research](https://www.blotato.com/research/social-media-agent-pricing)

**AI-native "AI social media manager" products**
- Beevi: autonomous AI social media manager for small businesses, founded 2026. No traction data. — [StartupHub](https://www.startuphub.ai/startups/beevi)
- Rework's autonomy grading (2026): Predis.ai's Auto Posting ships live unless review is turned on. Vista Social's agent handles comment and DM replies, while posting stays on the calendar. Sprinklr offers fully autonomous, semi-autonomous, or assisted modes set per workflow. — [Rework](https://resources.rework.com/tools/ai-agents/best-ai-agents-for-social-media-2026)
- Hostinger Social Media AI Agent: from $6.99/mo (1,000 credits). — [Hostinger](https://www.hostinger.com/social-media-ai-agent)
- Listed prices: FeedHive $15/mo Creator, $89/mo Business; Vista Social $79/mo, $149/mo for deeper automation. From search snippets of vendor and comparison pages; unverified. — [Rework](https://resources.rework.com/tools/ai-agents/best-ai-agents-for-social-media-2026)

**Meta's own AI for advertisers**
- WSJ (June 2025) reported Meta's goal of letting brands fully create and target ads with AI by end-2026: the brand supplies a product image and budget, and Meta generates image, video, and text, sets targeting, and suggests budget. — [Campaign Asia](https://www.campaignasia.com/article/meta-aims-to-fully-automate-ad-creation-with-ai-by-2026/cpzmsbgbq5e3xzp4nq0o99vel0)
- At the 2026 IAB NewFronts, Meta expanded Advantage+ creative:
  - Video generation from static assets.
  - AI voiceovers in testing.
  - Plain-language AI audience discovery planned by end-2026.
  - A beta reported +10% CTR and +8% CVR for advertisers using AI video for most ads. These are Meta-reported numbers.
  - Source: [MediaPost](https://www.mediapost.com/publications/article/418580/meta-unveils-enhanced-ai-business-assistant-autom.html)
- Large advertisers are wary of ceding control and fear dilution of brand voice and visual identity. — [eMarketer](https://www.emarketer.com/content/meta-ramps-up-genai-powered-ad-creation-marketers-weigh-consumer-trust)

### Inferences
- Publishing and scheduling are commoditized and cheap, and AI captioning is table stakes. Differentiation is more likely in reporting/insight automation, cross-client agency workflow, approval/brand-voice guardrails, and Threads coverage.
- Meta's end-to-end ad automation pressures agencies' paid-creative production. Organic content strategy, community, and client reporting remain agency territory.

### Gaps
- No reliable traction data (users, ARR, funding) for AI-native social agents. I didn't check TechCrunch or Product Hunt in detail.
- Canva Magic Studio and Later AI feature specifics were not verified.
- Korean AI-native SNS automation startups were not researched.

## 7. Platform policies: AI-content labeling and automation

### Takeaway
Meta has labeled AI content ("AI info") since May 2024 and requires disclosure for photorealistic AI video and audio. In December 2026, Instagram extended mandatory disclosure to photorealistic AI images: undisclosed realistic AI posts become ineligible for recommendation to new audiences. Disclosed AI content keeps normal distribution.

### Cited Findings
- Meta began labeling a wider range of AI video, audio, and images in May 2024, now shown as "AI info." Labels are based on industry-standard signals or user self-disclosure. Meta may require a label for photorealistic video or realistic audio. — [Meta Transparency Center](https://transparency.meta.com/governance/tracking-impact/labeling-ai-content); [Meta Help Center](https://www.meta.com/en-gb/help/artificial-intelligence/1783222608822690/)
- December 2026: Instagram requires disclosure for photorealistic AI-generated images, in addition to video and audio.
  - Undisclosed realistic AI content becomes ineligible for recommendations to new audiences.
  - Labels themselves don't reduce reach. Cartoons and minor edits are exempt.
  - On Facebook, the "AI creator" label is being replaced by an "AI-generated Page" label.
  - Meta admits detection can err.
  - Sources: [TechCrunch, 2026-12-02](https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/); [PetaPixel, 2026-12-03](https://petapixel.com/2026/12/03/ai-generated-photos-that-look-real-now-require-a-label-on-instagram/)

### Inferences
- Any product that generates realistic images or video for Instagram must set the AI disclosure flag automatically. Otherwise client posts lose reach to non-followers. This is a concrete compliance feature.

### Gaps
- I did not research Meta's spam/inauthentic-behavior rules on automation, Threads/Instagram API publishing rate limits, or automated DM/comment reply rules. These need a follow-up check of the Meta Platform Terms and Instagram Community Guidelines.
- I didn't check Korean regulatory requirements for AI-content labeling in ads (e.g., the AI Basic Act enforcement in 2026).
