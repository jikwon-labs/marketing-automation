import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("demo-links", "closed"));
});

test("초안을 다시 만드는 동안 아래 목록의 위치가 유지된다", async ({ page }) => {
  await page.goto("/demo/drafts");
  await page.evaluate(() => document.fonts.ready);
  const next = page.getByRole("button", { name: /^개발 비하인드/ });
  const remake = page.getByRole("button", { name: "다시 만들기", exact: true });
  await remake.click();
  await remake.click();
  await expect(page.getByText("초안을 다시 만들고 있어요")).toBeVisible();
  const during = await next.boundingBox();
  await expect(page.getByText("카드값 문자를 받고 나서야")).toBeVisible();
  expect(await next.boundingBox()).toEqual(during);
});

test("예약 충돌이 생겨도 입력칸과 예약 버튼은 움직이지 않는다", async ({ page }) => {
  await page.goto("/demo/clash");
  await page.evaluate(() => document.fonts.ready);
  const date = page.getByLabel("게시 날짜");
  const beforeDate = await date.boundingBox();
  const beforeButton = await page.getByRole("button", { name: "예약하기", exact: true }).boundingBox();
  const button = page.getByRole("button", { name: "그대로 예약하기", exact: true });
  await expect(button).toBeEnabled({ timeout: 10_000 });
  expect(await date.boundingBox()).toEqual(beforeDate);
  expect(await button.boundingBox()).toEqual(beforeButton);
});

test("답변이 준비되면 알림 목록의 기존 항목 위치가 유지된다", async ({ page }) => {
  await page.goto("/demo/ask");
  await page.evaluate(() => document.fonts.ready);
  await page.getByLabel("마케팅 질문").fill("다음엔 뭘 할까요?");
  await page.getByRole("button", { name: "질문 보내기" }).click();
  await page.getByRole("button", { name: /^알림/ }).click();
  const panel = page.getByRole("dialog", { name: "알림 목록" });
  const existing = panel.getByRole("link", { name: /게시 후 24시간 동안 답글/ });
  await expect(panel.getByText("AI가 답변을 준비하고 있어요")).toBeVisible();
  const during = await existing.boundingBox();
  await expect(panel.getByRole("link", { name: /답변을 확인해 보세요/ })).toBeVisible({ timeout: 10_000 });
  expect(await existing.boundingBox()).toEqual(during);
});

test("좁은 화면의 로딩 완료와 웹폰트 교체는 본문을 밀지 않는다", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript(() => {
    let shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
        if (!entry.hadRecentInput) shift += entry.value;
      }
      document.documentElement.dataset.layoutShift = String(shift);
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.route("**/*.woff2", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto("/demo/excluded");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => Number(document.documentElement.dataset.layoutShift ?? 0))).toBeLessThan(0.001);

  await page.unroute("**/*.woff2");
  await page.goto("/demo/making");
  await page.evaluate(() => document.fonts.ready);
  const list = page.getByRole("main").getByRole("list");
  const before = await list.boundingBox();
  await expect(page.getByRole("link", { name: "초안 보기" })).toBeVisible({ timeout: 10_000 });
  expect(await list.boundingBox()).toEqual(before);
});

test("태블릿에서 지난 게시물 표가 화면 밖으로 넘치지 않는다", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/demo/past");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);
  await expect(page.getByRole("button", { name: "올린 사람" })).toBeVisible();
});

test("초안 생성 상태가 완료되어도 항목의 크기가 유지된다", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  for (const [route, name, listName] of [
    ["excluded", /제외 이유를 반영해 다시 쓰기/, undefined],
    ["gsc", /초안 만들기/, "검색어 추천"],
    ["materials", /^초안 만들기$/, "소재 목록"],
  ] as const) {
    await page.goto(`/demo/${route}`);
    await page.evaluate(() => document.fonts.ready);
    const button = page.getByRole("button", { name }).first();
    const index = await button.evaluate((element) => {
      const item = element.closest("li")!;
      return Array.from(item.parentElement!.children).indexOf(item);
    });
    const item = page.getByRole("main").getByRole("list", { name: listName }).getByRole("listitem").nth(index);
    await button.click();
    const progress = item.getByRole("status");
    await expect(progress).toBeVisible();
    const during = await item.boundingBox();
    await expect(progress.getByRole("link", { name: "초안 보기" })).toBeVisible();
    expect(await item.boundingBox()).toEqual(during);
  }
});

test("좁은 설정 화면의 말투 선택 버튼이 화면 안에 들어온다", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/demo/settings");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(page.getByRole("group", { name: "말투" }).getByRole("button", { name: "전문적으로" })).toBeVisible();
});

test("예약 충돌 알림이 도착해도 열린 목록의 항목은 움직이지 않는다", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/demo/clash");
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole("button", { name: /^알림/ }).click();
  const panel = page.getByRole("dialog", { name: "알림 목록" });
  const existing = panel.getByRole("link", { name: /게시 후 24시간 동안 답글/ });
  const before = await existing.boundingBox();
  const incoming = panel.getByRole("link", { name: /같은 시간에 콘텐츠를 예약했어요/ });
  await expect(incoming).toBeVisible({ timeout: 10_000 });
  expect(await existing.boundingBox()).toEqual(before);
  await panel.getByRole("button", { name: "최신순" }).click();
  await expect(panel.getByRole("listitem").first()).toContainText("같은 시간에 콘텐츠를 예약했어요");
});
