// 개인 .env.local에 있는 운영 주소와 키를 시험 서버가 읽지 않게 한다.
import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

function localSettings() {
  try {
    const raw = execFileSync("supabase", ["status", "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return JSON.parse(raw);
  } catch {
    throw Error("먼저 pnpm db:start로 로컬 Supabase를 켜 주세요.");
  }
}
const local = localSettings();
const port = Number(process.argv[2]);
if (local.API_URL !== "http://127.0.0.1:54321" || new URL(local.DB_URL).host !== "127.0.0.1:54322" ||
    !local.PUBLISHABLE_KEY || !Number.isInteger(port)) throw Error("로컬 Supabase와 시험 포트를 확인해 주세요.");

const empty = Object.fromEntries([...readFileSync(".env.example", "utf8").matchAll(/^([A-Z][A-Z_0-9]*)=/gm)].map(([, name]) => [name, ""]));
const server = spawn("pnpm", ["exec", "next", "start", "-H", "127.0.0.1", "-p", String(port)], {
  stdio: "inherit",
  env: {
    ...process.env,
    ...empty,
    MORAK_CODEX_IMAGE: process.env.E2E_AI_SETTINGS === "1" ? process.env.E2E_CODEX_IMAGE ?? "" : "",
    TOKEN_KEY: process.env.E2E_AI_SETTINGS === "1" ? randomBytes(32).toString("hex") : "",
    DEMO_PAGES: "1",
    GOOGLE_LOGIN: "0",
    APP_URL: "http://127.0.0.1:" + port,
    DATABASE_URL: local.DB_URL,
    SUPABASE_URL: local.API_URL,
    SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.E2E_VIDEO_FILE ? local.SERVICE_ROLE_KEY : "",
  },
});
server.on("exit", (code) => process.exit(code ?? 1));
