import { defineConfig, devices } from "@playwright/test";

// 시험용 Supabase(pnpm db:start)와 빌드 결과(pnpm build)가 먼저 있어야 한다.
// 개발 서버(3217)를 켜 둔 채로 돌 수 있게 다른 포트를 쓴다.
const port = Number(process.env.E2E_PORT ?? 3218);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error("E2E_PORT 값을 확인해 주세요.");
const baseURL = "http://127.0.0.1:" + port;

export default defineConfig({
  testDir: "e2e",
  use: { baseURL, channel: "chrome", trace: "retain-on-failure" },
  webServer: {
    command: "pnpm exec next start -H 127.0.0.1 -p " + port,
    url: baseURL + "/login",
    reuseExistingServer: false,
    env: { DEMO_PAGES: "1" },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
  ],
});
