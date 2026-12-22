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
  await page.getByLabel("서비스 설명").fill("example.com 시험용 서비스\n둘째 줄");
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
