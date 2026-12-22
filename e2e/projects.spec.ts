import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const MAILPIT = "http://127.0.0.1:54324";

async function loginLink(email: string): Promise<string> {
  let link = "";
  await expect(async () => {
    const query = encodeURIComponent(`to:"${email}"`);
    const found = await (await fetch(`${MAILPIT}/api/v1/search?query=${query}`)).json();
    expect(found.messages.length).toBeGreaterThan(0);
    const mail = await (await fetch(`${MAILPIT}/api/v1/message/${found.messages[0].ID}`)).json();
    const url = new URL(mail.HTML.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"));
    link = url.pathname + url.search;
  }).toPass({ timeout: 10_000 });
  return link;
}

async function login(page: Page) {
  await page.addInitScript(() => localStorage.setItem("demo-links", "closed"));
  const email = `e2e-${randomUUID()}@example.com`;
  await page.goto("/login");
  await page.getByLabel("이메일").fill(email);
  await page.getByRole("button", { name: "로그인 링크 받기" }).click();
  await expect(page.getByRole("status")).toContainText(email);
  const link = await loginLink(email);
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "홍보할 서비스를 소개해 주세요" })).toBeVisible();
  return link;
}

async function addProject(page: Page, name: string) {
  await page.getByLabel("프로젝트 이름").fill(name);
  await page.getByLabel("서비스 설명").fill("example.com 시험용 서비스입니다.\n둘째 줄\n기록을 날짜별로 볼 수 있어요.\n필요한 기록을 검색할 수 있어요.\n사진을 첨부할 수 있어요.\n기록을 내보낼 수 있어요.\n글자 크기를 바꿀 수 있어요.");
  await page.getByRole("button", { name: "담백하게" }).click();
  await page.getByRole("button", { name: "프로젝트 만들기" }).click();
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

test("로그인하지 않으면 로그인 화면으로 간다", async ({ page }) => {
  await page.goto("/projects/new");
  await expect(page).toHaveURL(/\/login$/);
  await page.screenshot({ path: test.info().outputPath("login.png") });
  await page.getByLabel("이메일").fill("아무 말");
  await page.getByRole("button", { name: "로그인 링크 받기" }).click();
  await expect(page.getByText("이메일 주소를 다시 확인해 주세요.")).toBeVisible();
});

test("한 상자에 적으면 바로 스페이스로 들어간다", async ({ page, isMobile }, info) => {
  const shot = (name: string) => page.screenshot({ path: info.outputPath(`${name}.png`) });
  const usedLink = await login(page);
  await shot("new");

  const witty = page.getByRole("button", { name: "재치 있게" });
  await witty.click();
  await witty.click();
  await expect(witty).toHaveAttribute("aria-pressed", "false");
  await witty.click();
  await page.getByRole("button", { name: "프로젝트 만들기" }).click();
  await expect(page.getByText("프로젝트 이름을 입력해 주세요.")).toBeVisible();
  await expect(page.getByLabel("프로젝트 이름")).toBeFocused();
  await expect(witty).toHaveAttribute("aria-pressed", "true");
  await shot("error");

  await addProject(page, "시험 프로젝트");
  await expect(page.getByRole("link", { name: "https://example.com/" })).toBeVisible();
  await expect(page.getByText("담백하게")).toBeVisible();
  await shot("space");

  const openMenu = async () => {
    if (isMobile) await page.getByRole("button", { name: /프로젝트/ }).click();
  };
  await openMenu();
  await shot("menu");
  await page.getByRole("link", { name: "새 프로젝트" }).click();
  await expect(page).toHaveURL(/\/projects\/new$/);
  await addProject(page, "둘째 프로젝트");
  await openMenu();
  await page.getByRole("link", { name: "시험 프로젝트" }).click();
  await expect(page.getByRole("heading", { name: "시험 프로젝트" })).toBeVisible();
  if (isMobile) await expect(page.locator("#project-menu")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "둘째 프로젝트" })).toBeVisible();
  await openMenu();
  await page.getByRole("button", { name: "로그아웃" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto(usedLink);
  await expect(page.getByText("로그인 링크가 만료되었거나 이미 사용되었습니다.")).toBeVisible();
});

test("남의 프로젝트는 볼 수 없다", async ({ page, browser }) => {
  await login(page);
  await addProject(page, "내 프로젝트");
  const other = await (await browser.newContext()).newPage();
  await login(other);
  await other.goto(page.url());
  await expect(other.getByRole("heading", { name: "프로젝트를 찾을 수 없습니다" })).toBeVisible();
  await other.context().close();
});

test("로그인한 뒤 없는 주소를 열면 404 화면에서 돌아올 수 있다", async ({ page }) => {
  await login(page);
  expect((await page.goto("/no-such-page"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "페이지를 찾을 수 없습니다" })).toBeVisible();
  await page.getByRole("link", { name: "처음으로" }).click();
  await expect(page.getByRole("heading", { name: "홍보할 서비스를 소개해 주세요" })).toBeVisible();
});

test("실제 스페이스에서 초안을 만들고 검토·예약·제외·복원한다", async ({ page }) => {
  test.setTimeout(90000);
  await login(page);
  await addProject(page, "운영 시험");
  const root = page.url();
  const button = (name: string) => page.getByRole("button", { name, exact: true }).first();
  await expect(page.getByRole("navigation", { name: "데모 바로가기" })).toHaveCount(0);
  await page.getByPlaceholder("만들면서 겪은 일").fill("모바일 입력 과정을 두 단계 줄였어요.");
  await button("다음").click();
  await expect(page.getByText("3 / 4 · 계정 연결")).toBeVisible();
  await button("다음").click();
  await button("첫 초안 만들기").click();
  await expect(page.getByRole("heading", { name: "초안 검토 5개" })).toBeVisible();
  await button("다시 만들기").click();
  await button("더 짧게").click();
  await button("새 초안 만들기").click();
  await expect(page.getByText("요청한 느낌 · 더 짧게")).toBeVisible();
  await button("되돌리기").click();
  await expect(page.getByText("요청한 느낌 · 더 짧게")).toHaveCount(0);
  await button("제외").click();
  await page.getByPlaceholder("제외 사유").fill("같은 소재가 반복됨");
  let finishExclusion!: () => void;
  const exclusion = new Promise<void>((resolve) => { finishExclusion = resolve; });
  const delayExclusion = async (route: import("@playwright/test").Route) => {
    if (route.request().headers()["next-action"]) await exclusion;
    await route.continue();
  };
  await page.route("**/*", delayExclusion);
  await button("제외하기").click();
  await expect(page.locator("main article")).toHaveCount(4);
  await expect(page.getByRole("heading", { name: "초안 검토 5개" })).toBeVisible();
  const nextDraft = page.locator("main article").first();
  const pendingPosition = await nextDraft.boundingBox();
  finishExclusion();
  await expect(page.getByRole("heading", { name: "초안 검토 4개" })).toBeVisible();
  expect(await nextDraft.boundingBox()).toEqual(pendingPosition);
  await page.unroute("**/*", delayExclusion);
  await page.goto(root + "?view=excluded");
  await expect(page.getByText("제외 사유 · 같은 소재가 반복됨")).toBeVisible();
  await button("되살리기").click();
  await expect(page.getByText("제외한 콘텐츠가 없습니다.")).toBeVisible();
  await page.goto(root + "?view=write");
  await page.getByLabel("콘텐츠 내용").fill("다음 버전의 작은 변화");
  await expect(page.getByText("임시저장됨")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("콘텐츠 내용")).toHaveValue("다음 버전의 작은 변화");
  await button("카드 이미지 만들기").click();
  await button("다크").click();
  await expect(page.getByRole("img", { name: "첨부 이미지" })).toBeVisible();
  await button("예약하기").click();
  await expect(page).toHaveURL(/view=calendar/);
  await page.reload();
  await expect(page.getByRole("heading", { name: "예약된 콘텐츠 1개" })).toBeVisible();
  await page.getByRole("button", { name: /계정 연결 후 다시 승인해 주세요/ }).click();
  await button("예약 취소").click();
  await expect(page.getByRole("heading", { name: "예약된 콘텐츠 0개" })).toBeVisible();
  for (const view of [
    "materials",
    "stats",
    "links",
    "ga4",
    "gsc",
    "threads",
    "instagram",
    "settings",
    "advice",
    "account",
    "past",
    "memory",
    "member",
    "inbox",
    "campaigns",
  ]) {
    await page.goto(root + "?view=" + view);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByText("문제가 발생했습니다")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), view).toBe(false);
  }
});
test("추적 링크와 메모리, 계정 설정은 새로고침해도 남는다", async ({ page, request }) => {
  await login(page);
  await addProject(page, "데이터 시험");
  const root = page.url();
  await page.goto(root + "?view=links");
  await page.getByPlaceholder("링크 이름").fill("기능 안내");
  await page.getByLabel("공개 프로필에 표시").check();
  await page.getByRole("button", { name: "링크 만들기" }).click();
  await expect(page.getByText(/기능 안내 · 클릭 0회/)).toBeVisible();
  const path = await page.getByText("프로필 링크 페이지").getAttribute("href");
  const profile = await request.get(path!);
  const link = (await profile.text()).match(/href="(\/r\/[a-f0-9-]+)"/)?.[1];
  expect(link).toBeTruthy();
  const redirect = await request.get(link!, { maxRedirects: 0 });
  expect(redirect.status()).toBe(302);
  expect(redirect.headers().location).toContain("utm_content=");
  await page.reload();
  await expect(page.getByText(/기능 안내 · 클릭 1회/)).toBeVisible();
  await page.goto(root + "?view=memory");
  await page.getByPlaceholder(/지킬 내용/).fill("먼저 질문하기");
  await page.getByRole("button", { name: "추가", exact: true }).click();
  await expect(page.getByText("먼저 질문하기")).toBeVisible();
  await page.goto(root + "?view=account");
  await page.getByLabel("표시 이름").fill("테스트 팀원");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expect(page.getByText("저장했습니다.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("표시 이름")).toHaveValue("테스트 팀원");
});

test("공개 검토 링크는 선택한 글만 보여 주고 중지하면 열리지 않는다", async ({ page, browser }) => {
  await login(page);
  await addProject(page, "검토 시험");
  const root = page.url();
  await page.goto(root + "?view=write");
  await page.getByLabel("콘텐츠 내용").fill("검토용 첫 문장입니다. 두 번째 문장입니다.");
  await page.getByRole("button", { name: "초안 저장" }).click();
  await expect(page).toHaveURL(/view=drafts/);
  await page.locator("summary").filter({ hasText: "미리보기 공유" }).click();
  await page.getByRole("button", { name: "공개 링크 만들기" }).click();
  const url = await page.getByText("공유한 본문 보기").getAttribute("href");
  const outsider = await browser.newPage();
  await outsider.goto(url!);
  await expect(outsider.getByText("검토 시험")).toHaveCount(0);
  await outsider.getByPlaceholder("이 문장에 의견 남기기").last().fill("이 문장을 줄여 주세요.");
  await outsider.getByRole("button", { name: "등록" }).last().click();
  await expect(outsider.getByText("이 문장을 줄여 주세요.")).toBeVisible();
  await page.reload();
  await expect(page.getByText(/공유본 2번째 문장/)).toBeVisible();
  await page.locator("summary").filter({ hasText: "미리보기 공유" }).click();
  await page.getByRole("button", { name: "공유 중지" }).click();
  await expect(page.getByText("공개 링크 만들기")).toBeVisible();
  await outsider.reload();
  await expect(outsider.getByText("검토용 첫 문장입니다.")).toHaveCount(0);
  await outsider.close();
});

test("같은 채널의 같은 시각만 예약 충돌로 알리고 사람이 유지 여부를 정한다", async ({ page }) => {
  await login(page);
  await addProject(page, "시간 시험");
  const root = page.url();
  for (const text of ["첫 예약", "겹친 예약"]) {
    await page.goto(root + "?view=write");
    await page.getByLabel("콘텐츠 내용").fill(text);
    const label = text === "첫 예약" ? "예약하기" : "그대로 예약하기";
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page).toHaveURL(/view=calendar/);
  }
  await expect(page.getByRole("heading", { name: "예약된 콘텐츠 2개" })).toBeVisible();
  await page.goto(root + "?view=settings");
  await page.getByText("프로젝트 삭제", { exact: true }).click();
  await page.getByPlaceholder("시간 시험").fill("다른 이름");
  await page.getByRole("button", { name: "영구 삭제" }).click();
  await expect(page.getByText("프로젝트 이름이 다릅니다.")).toBeVisible();
  await page.getByPlaceholder("시간 시험").fill("시간 시험");
  await page.getByRole("button", { name: "영구 삭제" }).click();
  await expect(page).toHaveURL(/projects\/new$/);
});

test("이미지를 저장하는 동안 작성한 본문을 임시저장에도 반영한다", async ({ page }) => {
  await login(page);
  await addProject(page, "업로드 시험");
  await page.goto(page.url() + "?view=write");
  const input = page.getByLabel("콘텐츠 내용");
  await input.fill("올리기 전");
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/media/*", async (route) => {
    if (route.request().method() === "POST") await wait;
    await route.continue();
  });
  await page.getByRole("button", { name: "카드 이미지 만들기" }).click();
  const upload = page.waitForRequest((r) => r.method() === "POST" && r.url().includes("/media/"));
  await page.getByRole("button", { name: "다크", exact: true }).click();
  await upload;
  await expect(page.getByRole("button", { name: "초안 저장" })).toBeDisabled();
  await input.fill("업로드 중에 더 쓴 문장");
  release();
  await expect(page.getByRole("img", { name: "첨부 이미지" })).toBeVisible();
  await expect(input).toHaveValue("업로드 중에 더 쓴 문장");
  await expect(page.getByText("임시저장됨")).toBeVisible();
  await page.reload();
  await expect(input).toHaveValue("업로드 중에 더 쓴 문장");
  await expect(page.getByRole("img", { name: "첨부 이미지" })).toBeVisible();
});

test("자동 새로고침 뒤에도 다른 탭에서 먼저 저장한 초안을 덮어쓰지 않는다", async ({ page }) => {
  await login(page);
  await addProject(page, "동시 수정 시험");
  const root = page.url();
  await page.goto(root + "?view=write");
  await page.getByLabel("콘텐츠 내용").fill("원래 문장");
  await page.getByRole("button", { name: "초안 저장" }).click();
  await expect(page).toHaveURL(/view=drafts/);
  const other = await page.context().newPage();
  await page.clock.install();
  await page.reload();
  await other.goto(root + "?view=drafts");
  for (const tab of [page, other]) {
    await tab.getByRole("button", { name: "직접 수정" }).click();
    await tab.getByLabel("콘텐츠 내용").fill(tab === page ? "내 편집 내용" : "먼저 저장한 글");
  }
  await other.getByRole("button", { name: "초안 저장" }).click();
  await expect(other.locator("article").getByText("먼저 저장한 글", { exact: true })).toBeVisible();
  await page.bringToFront();
  const refreshed = page.waitForResponse((r) => r.request().headers().rsc === "1" && r.url().includes("view=drafts"));
  await page.clock.fastForward(61000);
  await (await refreshed).finished();
  await expect(page.getByLabel("콘텐츠 내용")).toHaveValue("내 편집 내용");
  await expect(page.getByText(/편집하는 동안 글이 바뀌었습니다/)).toBeVisible();
  await expect(page.getByRole("button", { name: "초안 저장" })).toBeDisabled();
  await expect(page.getByLabel("콘텐츠 내용")).toHaveValue("내 편집 내용");
  await other.reload();
  await expect(other.locator("article").getByText("먼저 저장한 글", { exact: true })).toBeVisible();
  await other.getByRole("button", { name: "승인하고 예약" }).click();
  await expect(other).toHaveURL(/view=calendar/);
  await page.bringToFront();
  await page.clock.fastForward(61000);
  await expect(page.getByRole("heading", { name: "초안 검토 0개" })).toBeVisible();
  await expect(page.getByLabel("콘텐츠 내용")).toHaveValue("내 편집 내용");
  await expect(page.getByRole("button", { name: "초안 저장" })).toBeDisabled();
  await other.close();
});

test("프로젝트 설정을 연달아 저장하고 새로고침해도 마지막 변경이 남는다", async ({ page, isMobile }) => {
  await login(page);
  await addProject(page, "설정 저장 시험");
  await page.goto(page.url() + "?view=settings");
  const save = page.getByRole("button", { name: "저장", exact: true });
  for (const value of ["첫 번째 수정", "두 번째 수정"]) {
    await page.getByLabel("프로젝트 이름").fill(value);
    await save.click();
    await expect(page.getByRole(isMobile ? "button" : "link", { name: value }).first()).toBeVisible();
    await expect(save).toBeEnabled();
  }
  await page.reload();
  await expect(page.getByLabel("프로젝트 이름")).toHaveValue("두 번째 수정");
});

test("이미지 업로드가 끝나기 전에는 소재와 프로젝트 로고를 저장하지 않는다", async ({ page }) => {
  await login(page);
  await addProject(page, "첨부 시험");
  const root = page.url();
  const buffer = await page.screenshot({ clip: { x: 0, y: 0, width: 30, height: 30 } });
  for (const view of ["materials", "settings"]) {
    await page.goto(root + "?view=" + view);
    const save = page.getByRole("button", { name: view === "materials" ? "추가" : "저장", exact: true });
    let release!: () => void;
    const wait = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(
      "**/media/*",
      async (route) => {
        if (route.request().method() === "POST") await wait;
        await route.continue();
      },
      { times: 1 },
    );
    if (view === "materials") await page.getByPlaceholder(/겪은 일이나/).fill("이미지와 함께 저장");
    await page.locator('input[type="file"]').first().setInputFiles({ name: "sample.png", mimeType: "image/png", buffer });
    await expect(save).toBeDisabled();
    const pendingPosition = await save.boundingBox();
    release();
    await expect(page.getByRole("img", { name: "첨부 이미지" })).toBeVisible();
    await expect(save).toBeEnabled();
    expect(await save.boundingBox()).toEqual(pendingPosition);
    await save.click();
    await expect(page.getByText("저장했습니다.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("img", { name: "첨부 이미지" }).first()).toBeVisible();
  }
});

test("여러 이미지의 순서와 설명은 임시저장과 초안 편집 뒤에도 일치한다", async ({ page }) => {
  await login(page);
  await addProject(page, "여러 장 시험");
  const root = page.url();
  const buffer = await page.screenshot({ clip: { x: 0, y: 0, width: 80, height: 80 } });
  await page.goto(root + "?view=write");
  await page.getByLabel("콘텐츠 내용").fill("여러 장을 순서대로 확인합니다.");
  await page.locator('input[type="file"][accept*="image"]').first().setInputFiles(
    ["a", "b"].map((name) => ({ name: name + ".png", mimeType: "image/png", buffer })),
  );
  const alt = (n: number) => page.getByLabel(n + "번째 이미지 대체 텍스트");
  await alt(1).fill("처음");
  await alt(2).fill("다음");
  await page.getByRole("button", { name: "앞으로", exact: true }).last().click();
  await expect(alt(1)).toHaveValue("다음");
  await expect(page.getByText("임시저장됨")).toBeVisible();
  await page.reload();
  await expect(alt(2)).toHaveValue("처음");
  await page.getByRole("button", { name: "초안 저장" }).click();
  await expect(page).toHaveURL(/view=drafts/);
  await expect(page.getByRole("img", { name: "다음", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "직접 수정" }).click();
  await page.getByRole("button", { name: "이미지 삭제" }).first().click();
  await expect(page.getByLabel("대체 텍스트", { exact: true })).toHaveValue("처음");
  await page.getByRole("button", { name: "초안 저장" }).click();
  await expect(page.getByRole("img", { name: "다음", exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("img", { name: "처음", exact: true })).toBeVisible();
});

test("검수와 연결 설정을 확인하고 공유를 중지하면 첨부도 닫힌다", async ({ page, request }, info) => {
  test.setTimeout(90000);
  await login(page);
  await addProject(page, "통합 화면 시험");
  const root = page.url();
  const shot = async (name: string) => {
    await page.evaluate(() => document.fonts.ready.then(() => true));
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), name).toBe(false);
    await page.screenshot({ path: info.outputPath(name + ".png"), fullPage: true });
  };
  await page.goto(root + "?view=write");
  const text = page.getByLabel("콘텐츠 내용");
  await text.fill("제품을 제공받아 써 봤습니다.");
  await page.getByRole("button", { name: "맞춤법·광고 표시 검수" }).click();
  await expect(page.getByText(/원문 · 제품/)).toBeVisible();
  await shot("write");
  await page.getByRole("button", { name: "이 제안 적용" }).first().click();
  await expect(text).toHaveValue("[광고] 제품을 제공받아 써 봤습니다.");
  const buffer = await page.screenshot({ clip: { x: 0, y: 0, width: 80, height: 80 } });
  await page.locator('input[type="file"][accept*="image"]').first().setInputFiles(
    ["a", "b"].map((name) => ({ name: name + ".png", mimeType: "image/png", buffer })),
  );
  await page.getByLabel("1번째 이미지 대체 텍스트").fill("앞면");
  await page.getByLabel("2번째 이미지 대체 텍스트").fill("뒷면");
  await page.getByRole("button", { name: "초안 저장" }).click();
  await expect(page).toHaveURL(/view=drafts/);
  await page.locator("summary").filter({ hasText: "미리보기 공유" }).click();
  await page.getByLabel("이미지와 대체 텍스트도 공유").check();
  await page.getByRole("button", { name: "공개 링크 만들기" }).click();
  const url = await page.getByText("공유한 본문 보기").getAttribute("href");
  expect((await request.get(url! + "/media/0")).headers()["content-type"]).toBe("image/jpeg");
  expect((await request.get(url! + "/media/1")).status()).toBe(200);
  expect((await request.get(url! + "/media/2")).status()).toBe(404);
  await page.getByRole("button", { name: "공유 중지" }).click();
  await expect(page.getByText("공개 링크 만들기")).toBeVisible();
  expect((await request.get(url! + "/media/0")).status()).toBe(404);
  for (const [view, label] of Object.entries({
    materials: "서비스 페이지 읽기", links: "서버 확인 매출", threads: "팔로워 연령대",
    instagram: "팔로워 연령대", advice: "기능 이해 중심", inbox: "스레드 답글 승인 대기열", campaigns: "Meta 광고 계정",
  })) {
    await page.goto(root + "?view=" + view);
    await expect(page.getByText(label).first()).toBeVisible();
    if (view === "inbox") await page.getByText(label).click();
    if (view === "campaigns") await expect(page.getByText("광고 설정을 확인하고 있습니다.")).toHaveCount(0);
    await shot(view);
  }
});

if (process.env.E2E_VIDEO_FILE) {
  test("비공개 MP4를 직접 올리고 공유를 중지하면 재생 주소도 닫힌다", async ({ page, request }) => {
    await login(page);
    await addProject(page, "동영상 시험");
    await page.goto(page.url() + "?view=write");
    await page.getByLabel("콘텐츠 내용").fill("동영상 첨부 시험");
    await page.locator('input[accept="video/mp4"]').setInputFiles(process.env.E2E_VIDEO_FILE!);
    await expect(page.locator("video")).toBeVisible({ timeout: 15000 });
    await expect.poll(() => page.locator("video").evaluate((v) => (v as HTMLVideoElement).duration)).toBeGreaterThan(3);
    await page.getByRole("button", { name: "초안 저장" }).click();
    await expect(page).toHaveURL(/view=drafts/);
    await page.locator("summary").filter({ hasText: "미리보기 공유" }).click();
    await page.getByLabel("동영상도 공유").check();
    await page.getByRole("button", { name: "공개 링크 만들기" }).click();
    const url = await page.getByText("공유한 본문 보기").getAttribute("href");
    const part = await request.get(url + "/media/video", { headers: { Range: "bytes=0-31" } });
    expect(part.status()).toBe(206);
    expect((await part.body()).length).toBe(32);
    await page.getByRole("button", { name: "공유 중지" }).click();
    await expect(page.getByText("공개 링크 만들기")).toBeVisible();
    expect((await request.get(url + "/media/video")).status()).toBe(404);
  });
}

test("서점 모임을 알리고 시간 변경 뒤 관련 글을 다시 검토한다", async ({ page }) => {
  test.setTimeout(90000);
  await login(page);
  const event = new Date(Date.now() + (7 * 24 + 9) * 3600000).toISOString().slice(0, 10);
  const intro = "저녁책방입니다. " + event + " 오후 4시 묵독 모임을 알리고 싶어요. 책 한 권을 가져오세요. 6명까지 무료입니다. 댓글로 신청해 주세요.";
  const button = (name: string) => page.getByRole("button", { name, exact: true }).first();
  await page.getByLabel("프로젝트 이름").fill("저녁책방");
  await page.getByLabel("서비스 설명").fill(intro);
  await button("프로젝트 만들기").click();
  await expect(page.getByRole("heading", { name: "저녁책방" })).toBeVisible();
  const root = page.url();
  await button("건너뛰기").click();
  await expect(page.getByText(/서버 관리자에게 스레드/)).toBeVisible();
  await button("다음").click();
  await button("첫 초안 만들기").click();
  await expect(page.getByText("모집 글 게시 · " + event + " 16:00 전까지 (한국 시간)")).toBeVisible();
  const drafts = page.getByRole("article");
  await expect(drafts).toHaveCount(3);
  for (const card of await drafts.all()) {
    const body = card.locator("p.whitespace-pre-wrap").first();
    await expect(body).toContainText("오후 4시 묵독 모임");
    await expect(body).toContainText("6명까지 무료");
    await expect(body).toContainText("댓글로 신청");
    await expect(body).not.toContainText("알리고 싶어요");
  }
  await page.screenshot({ path: test.info().outputPath("bookstore.png"), fullPage: true });
  await drafts.filter({ hasText: "인스타그램" }).first().getByRole("button", { name: "직접 수정" }).click();
  const body = page.getByLabel("콘텐츠 내용");
  const original = await body.inputValue();
  await button("카드 이미지 만들기").click();
  await page.getByLabel("카드 문구").fill("저녁책방에서 함께 읽어요");
  await button("컬러").click();
  await expect(page.getByRole("img", { name: "첨부 이미지" })).toBeVisible();
  await expect(body).toHaveValue(original);
  await page.getByLabel("게시 날짜", { exact: true }).fill(event);
  await page.getByLabel("게시 시간", { exact: true }).fill("16:00");
  await expect(page.getByRole("alert").filter({ hasText: "16:00 전까지" })).toBeVisible();
  await page.getByLabel("게시 시간", { exact: true }).fill("10:00");
  await button("초안 저장").click();
  await expect(body).toHaveCount(0);
  await drafts.filter({ hasText: "스레드" }).first().getByRole("button", { name: "승인하고 예약" }).click();
  await expect(page.getByRole("heading", { name: "예약된 콘텐츠 1개" })).toBeVisible();
  await page.goto(root + "?view=drafts");
  await page.getByRole("link", { name: "행사 정보 수정" }).click();
  await page.getByLabel("서비스 설명").fill(intro.replace("4시", "5시"));
  await button("저장").click();
  await expect(page.getByText(/관련 글 3개를 다시/).filter({ visible: true })).toBeVisible();
  await page.goto(root + "?view=calendar");
  await expect(page.getByRole("heading", { name: "예약된 콘텐츠 0개" })).toBeVisible();
  await page.goto(root + "?view=drafts");
  await expect(page.getByText(/원문의 행사 일정이 바뀌었/)).toHaveCount(3);
  await button("남은 초안 다시 만들기").click();
  await expect(page.getByText(/원문의 행사 일정이 바뀌었/)).toHaveCount(0);
  await expect(page.locator("article p.whitespace-pre-wrap").filter({ hasText: "오후 5시 묵독 모임" })).toHaveCount(3);
  await expect(page.getByRole("img", { name: "첨부 이미지" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test("소유자가 Claude와 OpenAI, Codex 연결을 교체해도 원문은 보이지 않는다", async ({ page }) => {
  await login(page);
  await addProject(page, "팀 AI 설정 시험");
  await page.goto(page.url() + "?view=settings");
  const panel = page.locator("#ai-settings");
  await expect(panel.getByText("AI 연결 · 등록 전")).toBeVisible();
  if (process.env.E2E_AI_SETTINGS !== "1") {
    await expect(panel.getByText(/TOKEN_KEY/)).toBeVisible();
    await expect(panel.getByLabel(/^Claude API 키/)).toHaveCount(0);
    return;
  }
  const key = "sk-ant-" + randomUUID();
  const budget = panel.getByLabel("월 예산(미국 달러)");
  await panel.getByLabel(/^Claude API 키/).fill(key);
  await budget.fill("0");
  await panel.getByRole("button", { name: "등록", exact: true }).click();
  await expect(panel.getByText("AI 연결 · Claude API 키 등록됨")).toBeVisible();
  await expect(panel.getByText(/남은 예산이 없어/)).toBeVisible();
  await page.reload();
  expect(await page.content()).not.toContain(key);
  await budget.fill("2.35");
  await panel.getByRole("button", { name: "예산 저장" }).click();
  await expect(panel.getByText(/남은 예산 \$2.35/)).toBeVisible();
  await panel.getByRole("button", { name: "연결 교체" }).click();
  await expect(panel.getByLabel("새 Claude API 키")).toHaveValue("");
  await panel.getByLabel("새 Claude API 키").fill(key + "2");
  await budget.fill("0");
  await panel.getByRole("button", { name: "새 연결 저장" }).click();
  await expect(panel.getByText(/남은 예산이 없어/)).toBeVisible();
  await expect(panel.getByLabel("새 Claude API 키")).toHaveCount(0);
  await panel.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await panel.screenshot({ path: test.info().outputPath("claude-settings.png") });
  const replace = panel.getByRole("button", { name: "연결 교체" });
  const save = panel.getByRole("button", { name: "새 연결 저장" });
  await replace.click();
  const select = panel.getByLabel("연결 방식");
  await panel.getByLabel("새 Claude API 키").fill(key);
  await select.selectOption("openai");
  await expect(panel.getByLabel("새 OpenAI API 키")).toHaveValue("");
  await panel.getByLabel("새 OpenAI API 키").fill("sk-proj-" + randomUUID());
  await save.click();
  await expect(panel.getByText("AI 연결 · OpenAI API 키 등록됨")).toBeVisible();
  await replace.click();
  await select.selectOption("codex");
  if (process.env.E2E_CODEX_IMAGE) {
    const token = randomUUID();
    await panel.getByLabel("새 Codex 액세스 토큰").fill(token);
    await panel.getByLabel("월 실행 한도(회)").fill("0");
    await save.click();
    await expect(panel.getByText("AI 연결 · Codex 액세스 토큰 등록됨")).toBeVisible();
    await page.reload();
    expect(await page.content()).not.toContain(token);
    await expect(panel.getByText(/남은 횟수가 없어/)).toBeVisible();
    await panel.getByLabel("월 실행 한도(회)").fill("12");
    await panel.getByRole("button", { name: "한도 저장" }).click();
    await expect(panel.getByText(/남은 횟수 12회/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await panel.screenshot({ path: test.info().outputPath("codex-settings.png") });
  } else {
    await expect(panel.getByText(/MORAK_CODEX_IMAGE/)).toBeVisible();
    await expect(save).toBeDisabled();
  }
  page.once("dialog", (dialog) => dialog.accept());
  await panel.getByRole("button", { name: "연결 삭제" }).click();
  await expect(panel.getByText("AI 연결 · 등록 전")).toBeVisible();
});
