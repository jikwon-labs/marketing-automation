import { expect, test, vi } from "vitest";
import { db, save } from "./db";
import { withProject } from "./project-action";
import { chargeAI } from "./quota";
import { requireUser } from "./supabase/server";

vi.mock("server-only", () => ({}));
vi.mock("./supabase/server", () => ({ requireUser: vi.fn() }));

test.runIf(process.env.TEST_LOCAL_DB === "1")("변경 시점에 팀 권한과 버전을 검사하고 AI 요청은 동시에 와도 30회로 제한한다", async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:54322/postgres");
  const userId = crypto.randomUUID();
  const sql = db();
  vi.mocked(requireUser).mockResolvedValue({ userId } as Awaited<ReturnType<typeof requireUser>>);
  const [space] = await sql`insert into public.workspace default values returning id`;
  try {
    await sql`insert into auth.users(id,email) values(${userId},${userId + "@example.com"})`;
    const [b] = await sql`insert into public.brand(workspace_id,name,features)
      values(${space.id},'시험','내용') returning id`;
    const task = vi.fn(async () => true);
    await expect(withProject(b.id, 0, task)).rejects.toThrow("접근 권한");
    await sql`insert into private.team values(${b.id},${userId})`;
    await expect(withProject(b.id, 0, task, true)).rejects.toThrow("소유자");
    await withProject(b.id, 0, ({ sql, s }) => save(sql, b.id, s));
    await expect(withProject(b.id, 0, task)).rejects.toThrow("바뀌었습니다");
    expect(task).not.toHaveBeenCalled();
    await sql`insert into private.activity(brand, person, action) select ${b.id},${userId},'다시 만들기' from generate_series(1,29)`;
    const results = await Promise.allSettled(["검수", "답글"].map((op) =>
      withProject(b.id, 1, ({ sql, user }) => chargeAI(sql, b.id, user, op))
    ));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")?.reason.message).toContain("30회");
  } finally {
    await sql`delete from public.workspace where id=${space.id} or id in
      (select workspace_id from public.workspace_member where user_id=${userId})`;
    await sql`delete from auth.users where id=${userId}`;
    await sql.end();
    vi.unstubAllEnvs();
  }
});
