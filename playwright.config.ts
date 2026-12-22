import { defineConfig, devices } from "@playwright/test";

// 시험용 Supabase(pnpm db:start)와 빌드 결과(pnpm build)가 먼저 있어야 한다.
// 개발 서버(3217)를 켜 둔 채로 돌 수 있게 다른 포트를 쓴다.
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://127.0.0.1:3218", channel: "chrome", trace: "retain-on-failure" },
  webServer: {
    command: "pnpm exec next start -p 3218",
    url: "http://127.0.0.1:3218/login",
    reuseExistingServer: false,
    env: { DEMO_PAGES: "1" },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
  ],
});
