import { expect, test } from "@playwright/test";
import { DEMO_STEPS } from "../src/lib/demo";

test("목업 화면이 모두 열리고 옆으로 넘치지 않는다", async ({ page }, info) => {
  // 모든 데모 경로를 순회하며 화면마다 스크린샷을 남긴다.
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // 404 화면은 브라우저가 스스로 오류로 적으므로 뺀다.
  page.on("console", (message) => {
    if (message.type() === "error" && !message.location().url.endsWith("/demo/missing")) errors.push(message.text());
  });
  await page.addInitScript(() => localStorage.setItem("demo-links", "closed"));
  for (const [step] of DEMO_STEPS) {
    expect((await page.goto(`/demo/${step}`))?.status(), step).toBe(step === "missing" ? 404 : 200);
    await expect(page.getByRole("heading", { level: 1 }), step).toBeVisible();
    if (step === "making") await expect(page.getByRole("link", { name: "초안 보기" })).toBeVisible({ timeout: 10_000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), step).toBe(false);
    await page.screenshot({ path: info.outputPath(`demo-${step}.png`) });
  }
  expect(errors).toEqual([]);
});

test("바로가기는 열고 닫을 수 있고 상태를 기억한다", async ({ page, isMobile }, info) => {
  await page.goto("/demo/advice");
  const panel = page.getByRole("navigation", { name: "데모 바로가기" });
  const openButton = page.getByRole("button", { name: "바로가기", exact: true });
  if (isMobile) await openButton.click();
  await expect(panel).toBeVisible();
  await page.screenshot({ path: info.outputPath("demo-panel.png") });
  // 화면 위에 얹히므로 열고 닫아도 본문 자리가 그대로고, 열려 있어도 알림을 누를 수 있다.
  const main = page.getByRole("main");
  const opened = await main.boundingBox();
  await page.getByRole("button", { name: /^알림/ }).click();
  await expect(page.getByRole("dialog", { name: "알림 목록" })).toBeVisible();
  await page.keyboard.press("Escape");
  await panel.getByRole("button").click();
  await expect(panel).toBeHidden();
  expect(await main.boundingBox()).toEqual(opened);
  await page.reload();
  await expect(openButton).toBeVisible();
  await openButton.click();
  await page.reload();
  await expect(panel).toBeVisible();
  await panel.getByRole("link", { name: "예약됨" }).click();
  await expect(page).toHaveURL(/\/demo\/schedule$/);
  await expect(panel).toBeVisible({ visible: !isMobile });
});

test("목업을 버튼만 눌러 끝까지 갈 수 있다", async ({ page, isMobile }, info) => {
  await page.addInitScript(() => localStorage.setItem("demo-links", "closed"));
  await page.goto("/demo/making");
  await page.getByRole("link", { name: "초안 보기" }).click({ timeout: 10_000 });

  await page.getByRole("button", { name: "수정하기" }).click();
  await page.getByLabel("AI 수정 요청").fill("더 짧게");
  await page.getByRole("button", { name: "수정 요청 보내기" }).click();
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByText("1월에 시작한 가계부를 1월에 포기한 적만 네 번이에요.")).toBeVisible();
  await page.getByRole("button", { name: "승인", exact: true }).click();
  await page.getByRole("button", { name: "제외하기" }).click();
  await expect(page.getByRole("button", { name: "제외하기" })).toBeDisabled();
  await page.screenshot({ path: info.outputPath("demo-reason.png") });
  await page.getByLabel("제외 사유").fill("숫자가 너무 많아요");
  await page.getByRole("button", { name: "제외하기" }).click();
  await page.getByRole("button", { name: /사용 사례/ }).click();
  await page.getByRole("button", { name: "이미지 추가" }).click();
  await page.getByRole("button", { name: "카드 이미지 만들기" }).click();
  await page.getByRole("button", { name: "저장" }).click();
  await page.getByRole("button", { name: "승인", exact: true }).click();
  await page.getByRole("button", { name: "콘텐츠 2개 예약하기" }).click();

  await page.getByRole("button", { name: "스레드 연결" }).click();
  await page.getByRole("button", { name: "인스타그램 연결" }).click();
  await page.getByRole("link", { name: "예약하기" }).click();
  await expect(page.getByRole("heading", { name: "콘텐츠 2개를 예약했습니다" })).toBeVisible();

  await page.goto("/demo/results");
  await page.getByRole("button", { name: "게시 재시도" }).click();
  await page.getByRole("button", { name: "게시 확인", exact: true }).click();
  await expect(page.getByRole("heading", { name: "모든 콘텐츠를 게시했습니다" })).toBeVisible();

  if (isMobile) await page.getByRole("button", { name: "영수증 가계부" }).click();
  await page.getByRole("link", { name: "인사이트" }).click();
  await page.getByLabel("마케팅 질문").fill("다음엔 뭘 할까요?");
  await page.getByRole("button", { name: "질문 보내기" }).click();
  await expect(page.getByText("다음엔 뭘 할까요?")).toBeVisible();
  await page.getByRole("button", { name: "추천 콘텐츠 5개 보기" }).click();
  await expect(page).toHaveURL(/\/demo\/advice$/);
  const cards = page.locator("#next-posts > ul > li");
  await expect(cards).toHaveCount(5);
  await cards.first().getByRole("button", { name: "승인", exact: true }).click();
  await cards.nth(1).getByRole("button", { name: "제외하기" }).click();
  await cards.nth(1).getByRole("button", { name: "비슷한 글이 있어요" }).click();
  await cards.nth(1).getByRole("button", { name: "제외하기" }).click();
  await page.locator("#next-posts").screenshot({ path: info.outputPath("demo-cards.png") });
  await cards.nth(1).getByRole("button", { name: "다시 포함하기" }).click();
  await cards.nth(1).getByRole("button", { name: "승인", exact: true }).click();
  await page.getByRole("button", { name: "콘텐츠 2개 예약하기" }).click();
  await expect(page).toHaveURL(/\/demo\/schedule$/);
});

test.describe("추가 기능 데모", () => {
  test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem("demo-links", "closed")));

  test("캘린더에서 콘텐츠를 모두 보고 시간을 바꾸거나 취소한다", async ({ page }, info) => {
    await page.goto("/demo/calendar");
    const posts = page.getByRole("button", { name: /^(예약됨|게시됨) / });
    await expect(posts).toHaveCount(20);
    // 채널마다 따로 본다.
    const channels = page.getByRole("group", { name: "채널" });
    await channels.getByRole("button", { name: "인스타그램" }).click();
    const instagram = await posts.count();
    await expect(posts.filter({ hasText: "스레드" })).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("demo-onechannel.png") });
    await channels.getByRole("button", { name: "스레드" }).click();
    await expect(posts).toHaveCount(20 - instagram);
    await channels.getByRole("button", { name: "전체 채널" }).click();
    await expect(posts).toHaveCount(20);
    await page.getByRole("button", { name: /죄책감만 쌓였어요/ }).click();
    await page.getByLabel("게시 날짜").fill("2027-01-25");
    await page.screenshot({ path: info.outputPath("demo-dialog.png") });
    await page.getByRole("button", { name: "저장" }).click();
    await page.getByRole("button", { name: /죄책감만 쌓였어요/ }).click();
    await expect(page.getByRole("dialog")).toContainText("1월 25일 월요일");
    await page.getByRole("button", { name: "예약 취소" }).click();
    await expect(posts).toHaveCount(19);
    await page.getByRole("button", { name: "실행 취소" }).click();
    await expect(posts).toHaveCount(20);
  });

  test("직접 작성한 콘텐츠는 검사를 통과해야 캘린더에 들어간다", async ({ page }) => {
    await page.goto("/demo/check");
    const reserve = page.getByRole("button", { name: "예약하기", exact: true });
    await expect(reserve).toBeDisabled();
    await page.getByRole("button", { name: "광고 표시 추가" }).click();
    await page.getByRole("button", { name: "인스타그램" }).click();
    await expect(reserve).toBeDisabled();
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
    await page.getByLabel("이미지 업로드").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
    await expect(page.getByAltText("업로드한 이미지")).toBeVisible();
    await reserve.click();
    await expect(page.getByRole("button", { name: /영수증 보관함/ })).toBeVisible();
  });

  test("작성 중에 팀원이 같은 시간에 예약하면 임시저장하고 알린다", async ({ page, isMobile }, info) => {
    await page.goto("/demo/clash");
    await expect(page.getByRole("button", { name: "예약하기", exact: true })).toBeEnabled();
    await page.getByLabel("콘텐츠 내용").fill("배달비를 모아 보니 6만 원이었어요.");
    const main = page.getByRole("main");
    const notice = main.getByRole("status").filter({ hasText: "제이님이 같은 시간에" });
    await expect(notice).toContainText("임시저장했습니다", { timeout: 10_000 });
    await expect(page.getByRole("button", { name: "그대로 예약하기" })).toBeEnabled();
    await page.screenshot({ path: info.outputPath("demo-overlap.png") });
    await notice.getByRole("button", { name: "예약된 콘텐츠 보기" }).click();
    // 보기만 하는 창이라 고치는 칸이 없다.
    const schedule = page.getByRole("dialog", { name: "예약된 콘텐츠" });
    await expect(schedule).toContainText("제이님이 예약");
    await expect(schedule.getByRole("textbox")).toHaveCount(0);
    await expect(schedule.getByRole("button", { name: /저장|예약 취소/ })).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("demo-schedule-view.png") });
    await schedule.getByRole("button", { name: /커피값, 식비에/ }).click();
    await expect(schedule.getByLabel("선택한 콘텐츠")).toContainText("1월 26일 화요일 오후 9:00");
    await page.getByRole("button", { name: "닫기", exact: true }).last().click();
    // 다른 화면에 다녀와도 알림을 누르면 쓰던 글이 그대로 있다.
    if (isMobile) await page.getByRole("button", { name: "영수증 가계부" }).click();
    await page.getByRole("link", { name: "통계" }).click();
    await expect(page.getByRole("heading", { name: "게시물 성과" })).toBeVisible();
    await page.getByRole("button", { name: /^알림/ }).click();
    const item = page.getByRole("link", { name: /같은 시간에 콘텐츠를 예약했어요/ });
    await expect(item).toBeVisible();
    await page.screenshot({ path: info.outputPath("demo-overlapbell.png") });
    await item.click();
    await expect(page.getByLabel("콘텐츠 내용")).toHaveValue("배달비를 모아 보니 6만 원이었어요.");
    await page.getByRole("button", { name: "오전 10:30으로 변경" }).click();
    await expect(notice).toHaveCount(0);
    await page.getByRole("button", { name: "예약하기", exact: true }).click();
    await expect(page.getByRole("button", { name: /^예약됨 .*오전 10:00.*영수증은 받은 날/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /^예약됨 .*오전 10:30.*배달비를 모아/ })).toBeVisible();
  });

  test("GA4 에서 게시 전후 방문을 보고 Search Console 검색어로 초안을 만든다", async ({ page, isMobile }, info) => {
    await page.goto("/demo/ga4");
    await expect(page.getByRole("button", { name: /1월 19일 화요일 .*16 → 44회/ })).toBeVisible();
    // 목록의 게시물을 가리키면 그래프도 그 날짜를 보여 준다.
    const row = page.getByRole("button", { name: /1월 19일 화요일 .*16 → 44회/ });
    await row.hover();
    await expect(page.getByText("1월 19일 화요일, 게시한 날")).toBeVisible();
    await page.screenshot({ path: info.outputPath("demo-website.png") });
    if (!isMobile) {
      // PC 에서는 마지막 게시물까지 내려가도 그래프가 화면에 남는다.
      await page.setViewportSize({ width: 1280, height: 620 });
      const last = page.getByRole("button", { name: /1월 11일 월요일 .*19 → 41회/ });
      await last.scrollIntoViewIfNeeded();
      await last.hover();
      await expect(page.getByText("1월 11일 월요일, 게시한 날")).toBeInViewport();
      await page.screenshot({ path: info.outputPath("demo-sticky.png") });
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await page.getByRole("heading", { name: "GA4" }).hover();
    await expect(page.getByText("1월 19일 화요일, 게시한 날")).toHaveCount(0);
    const openMenu = async () => {
      if (isMobile) await page.getByRole("button", { name: "영수증 가계부" }).click();
    };
    await openMenu();
    await page.getByRole("link", { name: "Search Console", exact: true }).click();
    await expect(page.getByRole("table", { name: "검색어" }).getByRole("row", { name: /^영수증 가계부 118/ })).toBeVisible();
    await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText(["검색어", "검색어로 추천하는 콘텐츠", "날짜별 클릭", "검색 결과에 나온 페이지"]);
    await page.getByRole("button", { name: "노출", exact: true }).click();
    await expect(page.getByRole("slider", { name: /^날짜별 노출/ })).toBeVisible();
    await page.screenshot({ path: info.outputPath("demo-search.png"), fullPage: true });
    await page.getByRole("button", { name: "영수증 정리 방법 초안 만들기" }).click();
    await page.getByRole("link", { name: "초안 보기" }).click();
    await expect(page.getByText("영수증 정리, 이 순서로 바꾸고 나서")).toBeVisible();
    // 연결을 끊으면 숫자 대신 연결 안내가 나온다.
    await openMenu();
    await page.getByRole("link", { name: "프로젝트 설정" }).click();
    await page.getByText("웹사이트 분석", { exact: true }).click();
    await page.getByRole("button", { name: "GA4 연결 해제" }).click();
    await page.screenshot({ path: info.outputPath("demo-google.png") });
    await openMenu();
    await page.getByRole("link", { name: "GA4", exact: true }).click();
    await expect(page.getByText("연결하면 게시 후")).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
  });

  test("지난 게시물은 표 제목을 눌러 정렬한다", async ({ page, isMobile }, info) => {
    await page.goto("/demo/past");
    const rows = page.locator("tbody tr");
    const header = (name: string) => page.locator("thead").getByRole("button", { name });
    await expect(rows.first()).toContainText("손으로 쓰세요?");
    await header("조회수").click();
    await expect(rows.first()).toContainText("610");
    // 아직 집계 중인 게시물은 방향을 바꿔도 맨 아래에 있다.
    await expect(rows.last()).toContainText("집계 중");
    await header("조회수").click();
    await expect(rows.first()).not.toContainText("610");
    await expect(rows.last()).toContainText("집계 중");
    await page.screenshot({ path: info.outputPath("demo-sorted.png") });
    await header("게시일").click();
    await expect(rows.first()).toContainText("손으로 쓰세요?");
    // 누가 올렸는지 보고 사람별로 모은다.
    const teammate = rows.filter({ hasText: "제이" });
    await expect(teammate).toHaveCount(2);
    if (!isMobile) {
      await header("올린 사람").click();
      await expect(rows.first()).toContainText("제이");
      await expect(rows.nth(1)).toContainText("제이");
    }
    await page.screenshot({ path: info.outputPath("demo-uploader.png") });
    await teammate.first().getByRole("button").click();
    await expect(page.getByRole("dialog")).toContainText("올린 사람 제이");
  });

  test("통계는 채널과 지표를 바꿔 보고 게시물을 연다", async ({ page }, info) => {
    await page.goto("/demo/stats");
    // 두 채널을 함께 보다가 스레드만 본다.
    const comparison = page.getByRole("table");
    await expect(comparison.getByRole("row", { name: /^스레드 15개/ })).toBeVisible();
    await expect(comparison.getByRole("row", { name: /^인스타그램 3개/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /^가입/ })).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("demo-together.png"), fullPage: true });
    await page.getByRole("button", { name: "스레드", exact: true }).click();
    await page.getByRole("button", { name: /^가입/ }).click();
    await expect(page.getByRole("heading", { name: "게시물별 가입" })).toBeVisible();
    await page.getByRole("button", { name: /^답글/ }).click();
    const bar = page.getByRole("button", { name: /1월 8일 금요일 질문형/ });
    await bar.focus();
    await page.screenshot({ path: info.outputPath("demo-tooltip.png") });
    await bar.click();
    await expect(page.getByRole("dialog")).toContainText("월말에 몰아서");
    await page.getByRole("button", { name: "닫기" }).click();
    await page.getByRole("button", { name: "인스타그램" }).click();
    await expect(page.getByRole("heading", { name: "게시물별 댓글" })).toBeVisible();
  });

  test("통계 기간을 24시간부터 직접 고른 날짜까지 바꾼다", async ({ page }, info) => {
    await page.goto("/demo/stats");
    const bars = page.getByRole("main").getByRole("button", { name: /월 \d+일 .+, 조회수 \d+/ });
    const pick = (name: string) => page.getByRole("button", { name, exact: true }).click();
    await expect(bars).toHaveCount(18);
    await pick("스레드");
    await expect(bars).toHaveCount(15);
    await pick("24시간");
    await expect(bars).toHaveCount(1);
    await expect(bars).toHaveAccessibleName(/집계 중$/);
    await page.screenshot({ path: info.outputPath("demo-day.png") });
    await pick("인스타그램");
    await expect(page.getByText("이 기간에 게시한 콘텐츠가 없습니다.")).toBeVisible();
    await pick("스레드");
    await pick("1주");
    await expect(bars).toHaveCount(3);
    await expect(page.getByText(/^이전 1주/)).toHaveCount(4);
    await pick("2주");
    await expect(bars).toHaveCount(5);
    await pick("기간 선택");
    await page.getByLabel("시작일").fill("2027-01-01");
    await page.getByLabel("종료일").fill("2027-01-08");
    await expect(bars).toHaveCount(5);
    await expect(page.getByText(/^이전 8일/)).toHaveCount(4);
    await page.screenshot({ path: info.outputPath("demo-range.png") });
  });

  test("설정에서 이름, 팀원, 메일 주소를 바꾸면 메뉴에도 보인다", async ({ page, isMobile }, info) => {
    await page.goto("/demo/settings");
    await page.getByLabel("프로젝트 이름", { exact: true }).fill("새 이름");
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
    await page.getByLabel("프로젝트 이미지 변경").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
    await page.getByRole("button", { name: "저장" }).click();
    await expect(page.getByText("저장했습니다.")).toBeVisible();
    await page.locator("summary", { hasText: "팀원" }).click();
    await page.getByLabel("팀원 이메일").fill("a@example.com");
    await page.getByRole("button", { name: "추가", exact: true }).click();
    if (isMobile) await page.getByRole("button", { name: "새 이름" }).click();
    await expect(page.getByRole("link", { name: "새 이름" }).locator("img")).toBeVisible();
    await expect(page.getByRole("link", { name: "a@example.com" })).toBeVisible();
    await page.screenshot({ path: info.outputPath("demo-menu.png") });
    await page.getByRole("link", { name: "계정 설정" }).click();
    await expect(page.getByRole("heading", { name: "계정 설정" })).toBeVisible();
    await expect(page.getByLabel("결과를 받을 이메일")).toHaveCount(0);
    await page.getByRole("switch", { name: /^결과 메일 받기/ }).check();
    await page.getByLabel("결과를 받을 이메일").fill("Me@Example.com");
    await page.getByRole("button", { name: "추가", exact: true }).click();
    await expect(page.getByText("이미 등록된 이메일입니다.")).toBeVisible();
    await page.screenshot({ path: info.outputPath("demo-mailon.png") });
    await page.getByLabel("결과를 받을 이메일").fill("b@example.com");
    await page.getByRole("button", { name: "추가", exact: true }).click();
    await page.getByRole("link", { name: "메일 미리보기" }).click();
    await expect(page.getByText("me@example.com, b@example.com")).toBeVisible();
  });

  test("마음에 들지 않는 초안은 눌러서 다시 만든다", async ({ page }, info) => {
    await page.goto("/demo/drafts");
    const before = page.getByText("매년 1월에 가계부를 시작했는데");
    await expect(before).toBeVisible();
    const remake = page.getByRole("button", { name: "다시 만들기", exact: true });
    const tone = page.getByLabel("어떤 느낌으로 바꿀까요?");
    await remake.click();
    await page.getByRole("button", { name: "더 친근하게" }).click();
    await expect(tone).toHaveValue("더 친근하게");
    await tone.fill("더 친근하게, 친구에게 말하듯이");
    await page.screenshot({ path: info.outputPath("demo-tone.png") });
    await remake.click();
    await expect(page.getByText("초안을 다시 만들고 있어요")).toBeVisible();
    await expect(page.getByText("카드값 문자를 받고 나서야")).toBeVisible();
    await expect(before).toHaveCount(0);
    await expect(page.getByText("더 친근하게, 친구에게 말하듯이")).toBeVisible();
    await page.screenshot({ path: info.outputPath("demo-remake.png") });
    // 적었던 느낌에서 이어서 고칠 수 있고, 비워도 만들 수 있다.
    await remake.click();
    await expect(tone).toHaveValue("더 친근하게, 친구에게 말하듯이");
    await page.getByRole("button", { name: "취소" }).click();
    await page.getByRole("button", { name: "이전 초안" }).click();
    await expect(before).toBeVisible();
    // 승인한 초안은 그대로 두고 나머지만 바꾼다.
    await page.getByRole("button", { name: "승인", exact: true }).click();
    await page.getByRole("button", { name: "남은 초안 4개 모두 다시 만들기" }).click();
    await page.getByRole("button", { name: "초안 4개 다시 만들기", exact: true }).click();
    await expect(page.getByRole("button", { name: /^질문형.*영수증, 받자마자 버리시나요/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /^공감형.*매년 1월에/ })).toBeVisible();
  });

  test("AI 는 제외한 콘텐츠를 보고 초안을 쓴다", async ({ page }, info) => {
    await page.goto("/demo/next");
    await page.getByRole("button", { name: /^활용 팁/ }).click();
    await expect(page.getByText("반영한 제외 사유")).toBeVisible();
    await expect(page.getByText("너무 광고처럼 읽혀요")).toBeVisible();
    await page.screenshot({ path: info.outputPath("demo-basis.png") });
    await page.goto("/demo/excluded");
    await page.getByRole("button", { name: "기능 소개 제외 이유를 반영해 다시 쓰기" }).click();
    const link = page.getByRole("link", { name: "초안 보기" });
    await expect(link).toBeVisible();
    await page.screenshot({ path: info.outputPath("demo-rewrite.png") });
    await link.click();
    await page.getByRole("button", { name: /가계부 쓰는 시간이 아까워서/ }).click();
    await expect(page.getByText("제외한 콘텐츠를 다시 썼어요.")).toBeVisible();
    await expect(page.getByText("너무 광고처럼 읽혀요")).toBeVisible();
  });

  test("제외한 콘텐츠를 사유와 함께 보고 되살린다", async ({ page }) => {
    await page.goto("/demo/excluded");
    await expect(page.getByRole("heading", { name: "제외한 콘텐츠 2개" })).toBeVisible();
    await expect(page.getByText("너무 광고처럼 읽혀요")).toBeVisible();
    await page.getByRole("button", { name: "기능 소개 다시 포함하기" }).click();
    await expect(page.getByRole("heading", { name: "제외한 콘텐츠 1개" })).toBeVisible();
    await page.getByRole("link", { name: "초안 검토로 이동" }).click();
    await page.getByRole("button", { name: /이제 고민하지 마세요/ }).click();
    await expect(page.getByText("모든 지출 관리가 끝납니다.")).toBeVisible();
  });

  test("알림이 떠 있으면 뒤 화면이 움직이지 않는다", async ({ page, isMobile }) => {
    const touch = isMobile ? await page.context().newCDPSession(page) : null;
    await page.goto("/demo/past");
    const scroll = async () => {
      if (touch) {
        await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 190, y: 720 }] });
        for (const y of [660, 600, 540, 480, 420]) {
          await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 190, y }] });
        }
        await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      } else {
        await page.mouse.move(500, 500);
        await page.mouse.wheel(0, 300);
      }
      await page.waitForTimeout(300);
      return page.evaluate(() => window.scrollY);
    };
    const bell = page.getByRole("button", { name: /^알림/ });
    await bell.click();
    const width = (await page.getByRole("main").boundingBox())!.width;
    expect(await scroll()).toBe(0);
    await page.keyboard.press("Escape");
    expect((await page.getByRole("main").boundingBox())!.width).toBe(width);
    expect(await scroll()).toBeGreaterThan(0);
  });

  test("질문 답변이 끝나면 다른 화면에서도 알림으로 받는다", async ({ page, isMobile }, info) => {
    await page.goto("/demo/ask");
    const bell = page.getByRole("button", { name: /^알림/ });
    await expect(bell).toHaveAccessibleName("알림, 읽지 않음 5개");
    await page.getByLabel("마케팅 질문").fill("언제 올리는 게 좋아요?");
    await page.getByRole("button", { name: "질문 보내기" }).click();
    await expect(page.getByText("답변을 준비하고 있어요. 다른 화면으로")).toBeVisible();
    if (isMobile) await page.getByRole("button", { name: "영수증 가계부" }).click();
    await page.getByRole("link", { name: "통계" }).click();
    await expect(page.getByRole("heading", { name: "게시물 성과" })).toBeVisible();
    await bell.click();
    const list = page.getByRole("dialog", { name: "알림 목록" });
    await expect(list).toContainText("AI가 답변을 준비하고 있어요");
    await expect(list.getByRole("link", { name: /답변을 확인해 보세요/ })).toContainText("언제 올리는 게 좋아요?", { timeout: 10_000 });
    // 알림 창은 종 바로 아래, 오른쪽에 붙어서 열린다.
    const [button, panel] = [await bell.boundingBox(), await list.boundingBox()];
    expect(Math.abs(button!.x + button!.width - (panel!.x + panel!.width))).toBeLessThan(24);
    await page.screenshot({ path: info.outputPath("demo-bell.png") });
    await list.getByRole("link", { name: /답변을 확인해 보세요/ }).click();
    await expect(page).toHaveURL(/\/demo\/ask$/);
    await expect(list).toBeHidden();
    await expect(page.getByText("언제 올리는 게 좋아요?").filter({ visible: true })).toHaveCount(1);
    await expect(bell).toHaveAccessibleName("알림, 읽지 않음 4개");
    await bell.click();
    await list.getByRole("button", { name: "모두 읽음" }).click();
    await expect(bell).toHaveAccessibleName("알림");
  });

  test("팀원을 누르면 그 팀원이 한 일이 나온다", async ({ page, isMobile }, info) => {
    await page.goto("/demo/calendar");
    if (isMobile) await page.getByRole("button", { name: "영수증 가계부" }).click();
    await expect(page.getByRole("link", { name: "팀원 초대" })).toHaveCount(0);
    await page.getByRole("link", { name: "제이" }).click();
    await expect(page.getByRole("heading", { name: "제이" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^초안 작성/ })).toHaveCount(2);
    await page.screenshot({ path: info.outputPath("demo-activity.png") });
    await page.getByRole("button", { name: /^게시 시간 변경/ }).click();
    await expect(page.getByRole("dialog")).toContainText("1월 26일 화요일 오후 9:00");
  });

  test("표시 이름을 바꾸면 이름이 나오는 곳이 모두 바뀐다", async ({ page, isMobile }, info) => {
    await page.goto("/demo/account");
    await page.getByLabel("표시 이름").fill("바다");
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await expect(page.getByText("저장했습니다.")).toBeVisible();
    await page.screenshot({ path: info.outputPath("demo-displayname.png") });
    const open = async (name: string) => {
      if (isMobile) await page.getByRole("button", { name: "영수증 가계부" }).click();
      await page.getByRole("link", { name, exact: true }).click();
    };
    await open("지난 게시물");
    const rows = page.locator("tbody tr");
    await expect(rows.filter({ hasText: "바다" })).toHaveCount(16);
    await expect(rows.filter({ hasText: "제이" })).toHaveCount(2);
    await expect(page.getByRole("main")).not.toContainText("teammate@example.com");
    // 비우면 이름으로 돌아간다.
    await open("계정 설정");
    await page.getByLabel("표시 이름").fill("");
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await open("지난 게시물");
    await expect(rows.filter({ hasText: "김하늘" })).toHaveCount(16);
  });

  test("누르는 줄은 두 번 눌러도 글자가 선택되지 않는다", async ({ page }) => {
    const selected = () => page.evaluate(() => String(getSelection()).trim());
    await page.goto("/demo/settings");
    // 설명 글은 그대로 선택할 수 있다.
    await page.getByRole("heading", { name: "프로젝트 설정" }).dblclick({ position: { x: 20, y: 14 } });
    expect(await selected()).not.toBe("");
    await page.evaluate(() => getSelection()?.removeAllRanges());
    const row = page.locator("summary").getByText("게시 주기");
    const before = await row.boundingBox();
    await row.dblclick();
    expect(await selected()).toBe("");
    // 열려 있던 다른 줄이 닫히면서 누르던 줄이 밀리지 않는다.
    await row.click();
    expect(await row.boundingBox()).toEqual(before);
    await page.goto("/demo/account");
    await page.getByText("표시 이름", { exact: true }).dblclick();
    expect(await selected()).toBe("");
    const input = page.getByLabel("표시 이름");
    await input.dblclick();
    expect(await input.evaluate((el: HTMLInputElement) => el.selectionEnd! - el.selectionStart!)).toBeGreaterThan(0);
  });

  test("게시 주기를 바꾸면 다음 초안 개수가 바뀐다", async ({ page, isMobile }, info) => {
    await page.goto("/demo/cadence");
    const status = page.getByRole("status").filter({ hasText: "초안" });
    await expect(status).toContainText("매주 일요일에 다음 일주일 치 초안 5개");
    const threads = page.getByRole("region", { name: "스레드 게시 주기" });
    await threads.getByRole("button", { name: "매일" }).click();
    await expect(status).toContainText("초안 9개");
    await threads.getByRole("button", { name: "하루 2개" }).click();
    await page.getByLabel("초안 만드는 날").selectOption("금");
    await expect(status).toContainText("매주 금요일에 다음 일주일 치 초안 16개");
    await page.waitForTimeout(300);
    await page.screenshot({ path: info.outputPath("demo-pace.png") });
    if (isMobile) await page.getByRole("button", { name: "영수증 가계부" }).click();
    await page.getByRole("link", { name: /초안 검토/ }).click();
    await expect(page.getByText("다음 초안은 금요일에 16개 만듭니다.")).toBeVisible();
    await page.getByRole("link", { name: "게시 주기 변경" }).click();
    // 모두 끄면 자동으로 만들지 않는다.
    await threads.getByRole("button", { name: "모두 해제" }).click();
    const instagram = page.getByRole("region", { name: "인스타그램 게시 주기" });
    await instagram.getByRole("button", { name: "화요일" }).click();
    await instagram.getByRole("button", { name: "토요일" }).click();
    await expect(page.getByText("초안은 자동으로 만들지 않습니다.")).toBeVisible();
  });

  test("프로젝트는 이름을 똑같이 적어야 삭제된다", async ({ page }, info) => {
    await page.goto("/demo/delete");
    await page.getByRole("button", { name: "삭제", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "프로젝트를 삭제할까요?" });
    const remove = dialog.getByRole("button", { name: "프로젝트 삭제" });
    await dialog.getByRole("textbox").fill("영수증");
    await expect(remove).toBeDisabled();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    await page.screenshot({ path: info.outputPath("demo-remove.png") });
    await dialog.getByRole("button", { name: "취소" }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole("button", { name: "삭제", exact: true }).click();
    await expect(dialog.getByRole("textbox")).toHaveValue("");
    await dialog.getByRole("textbox").fill("영수증 가계부");
    await remove.click();
    await expect(page).toHaveURL(/\/demo\/new$/);
  });

  test("위쪽 줄은 스크롤해도 그 자리에 있다", async ({ page }) => {
    await page.goto("/demo/past");
    const bell = page.getByRole("button", { name: /^알림/ });
    const before = await bell.boundingBox();
    await page.evaluate(() => window.scrollTo(0, 500));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
    expect(await bell.boundingBox()).toEqual(before);
    await bell.click();
    await expect(page.getByRole("dialog", { name: "알림 목록" })).toBeVisible();
  });

  test("연결 계정마다 다른 데이터를 보여 준다", async ({ page, isMobile }, info) => {
    await page.goto("/demo/calendar");
    if (isMobile) await page.getByRole("button", { name: "영수증 가계부" }).click();
    await page.getByRole("link", { name: "스레드", exact: true }).click();
    await expect(page.getByRole("heading", { name: "날짜별 프로필 조회수" })).toBeVisible();
    const chart = page.getByRole("slider");
    await chart.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(chart).toHaveAttribute("aria-valuetext", /1월 20일 수요일 23/);
    await page.screenshot({ path: info.outputPath("demo-line.png") });
    if (isMobile) await page.getByRole("button", { name: "영수증 가계부" }).click();
    await page.getByRole("link", { name: "인스타그램", exact: true }).click();
    await expect(page.getByRole("heading", { name: "날짜별 도달" })).toBeVisible();
  });

  test("소재함에 남긴 메모가 초안이 된다", async ({ page }) => {
    await page.goto("/demo/materials");
    await page.getByLabel("소재 메모").fill("다크 모드를 넣었더니 밤에 쓰기 편해졌다");
    await page.getByRole("button", { name: "소재 저장" }).click();
    const list = page.getByRole("list", { name: "소재 목록" }).getByRole("listitem");
    const first = list.first();
    await expect(first).toContainText("다크 모드");
    await first.getByRole("button", { name: "초안 만들기" }).click();
    await first.getByRole("link", { name: "초안 보기" }).click();
    await expect(page.getByRole("button", { name: /다크 모드를 넣었더니/ })).toBeVisible();
    await page.goto("/demo/materials");
    await page.getByRole("group", { name: "소재 종류별 보기" }).getByRole("button", { name: "목표 달성" }).click();
    await expect(list).toHaveCount(1);
  });

  test("AI 메모리를 고치고 질문을 소재로 보낸다", async ({ page, isMobile }, info) => {
    await page.goto("/demo/memory");
    const tone = page.getByRole("region", { name: "선호하는 말투" });
    await tone.getByRole("button", { name: "선호하는 말투 추가" }).click();
    await tone.getByLabel("기억할 내용").fill("한 문장은 짧게");
    await tone.getByLabel("추가 이유 (선택)").fill("길면 안 읽혀서");
    await page.screenshot({ path: info.outputPath("demo-memo.png") });
    await tone.getByRole("button", { name: "저장" }).click();
    await expect(tone.getByRole("listitem")).toHaveCount(3);
    await expect(tone.getByRole("listitem").first()).toContainText("메모: 길면 안 읽혀서");
    await expect(tone.getByRole("listitem").first()).toContainText("하늘 · 1월 22일 금요일 추가");
    await tone.getByRole("button", { name: "느낌표는 쓰지 않기 삭제" }).click();
    await expect(tone.getByRole("listitem")).toHaveCount(2);
    await tone.getByRole("button", { name: "한 문장은 짧게 수정" }).click();
    await tone.getByLabel("기억할 내용").fill("한 문장은 40자 안으로");
    await tone.getByRole("button", { name: "저장" }).click();
    await expect(tone.getByText("한 문장은 40자 안으로")).toBeVisible();
    await page.getByRole("button", { name: "소재로 저장" }).first().click();
    await expect(page.getByText("소재함에 저장했습니다")).toBeVisible();
    if (isMobile) await page.getByRole("button", { name: "영수증 가계부" }).click();
    await page.getByRole("link", { name: "소재함" }).click();
    await expect(page.getByText("자주 받는 질문: 영수증 사진은 어디에 저장되나요?")).toBeVisible();
  });
});

test("팀이 있으면 바로 팀 화면으로, 처음이면 온보딩으로 간다", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("demo-links", "closed"));
  for (const [from, button] of [["login", "Google로 로그인"], ["invited", "Google로 참여하기"]]) {
    await page.goto(`/demo/${from}`);
    await page.getByRole("link", { name: button }).click();
    await expect(page).toHaveURL(/\/demo\/calendar$/);
  }

  await page.goto("/demo/login");
  await page.getByRole("link", { name: "처음 가입한 계정으로 보기" }).click();
  await page.getByRole("button", { name: "다음", exact: true }).click();
  await page.getByLabel("만들면서 겪은 일").fill("할인 처리에 2주 걸림");
  await page.getByRole("button", { name: "다음", exact: true }).click();
  await expect(page.getByRole("link", { name: "나중에 연결하기" })).toBeVisible();
  await page.getByRole("button", { name: "스레드 연결" }).click();
  await page.getByRole("link", { name: "다음", exact: true }).click();
  await expect(page.getByRole("button", { name: "건너뛰고 초안 만들기" })).toBeVisible();
  await page.getByLabel("팀원 이메일").fill("new@example.com");
  await page.getByRole("button", { name: "추가", exact: true }).click();
  await expect(page.getByRole("button", { name: "초대 링크 복사" })).toBeVisible();
  await page.getByRole("button", { name: "초안 만들기", exact: true }).click();
  await expect(page.getByRole("link", { name: "초안 보기" })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("heading", { name: "초안 4개를 만들었어요" })).toBeVisible();
  await expect(page.getByText("사용 사례 초안은 소재를 추가하면")).toBeVisible();
});

test("재료가 없으면 겪은 일을 지어내지 않고, 소재를 더하면 만든다", async ({ page }, info) => {
  await page.addInitScript(() => localStorage.setItem("demo-links", "closed"));
  await page.goto("/demo/experience");
  await page.getByRole("button", { name: "건너뛰기" }).click();
  await page.getByRole("link", { name: "나중에 연결하기" }).click();
  await page.getByRole("button", { name: "건너뛰고 초안 만들기" }).click();
  await expect(page.getByRole("heading", { name: "초안 3개를 만들었어요" })).toBeVisible({ timeout: 10_000 });
  await page.screenshot({ path: info.outputPath("demo-plain.png") });
  await page.getByRole("link", { name: "초안 보기" }).click();
  await expect(page.getByText("가계부를 꾸준히 쓰기 어렵다면 영수증부터 사진으로 남겨 보세요.")).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(3);
  await page.screenshot({ path: info.outputPath("demo-plain-drafts.png") });
  await page.getByRole("button", { name: "다시 만들기", exact: true }).click();
  await page.getByRole("button", { name: "다시 만들기", exact: true }).last().click();
  await expect(page.getByText("가계부에 직접 적기 번거롭다면")).toBeVisible();

  await page.getByRole("link", { name: "소재 추가하기" }).click();
  await expect(page.getByText("저장한 소재가 없습니다.")).toBeVisible();
  await page.getByRole("button", { name: "사용자 피드백" }).first().click();
  await page.getByRole("textbox").first().fill("매주 일요일에 몰아서 정리한다고 함");
  await page.getByRole("button", { name: "소재 저장" }).click();
  await page.getByRole("button", { name: "초안 만들기" }).click();
  await page.getByRole("link", { name: "초안 보기" }).click();
  await expect(page.getByText("개발 비하인드 초안은 소재를 추가하면")).toBeVisible();
});
