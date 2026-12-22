import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { db, loadSpace, save, studio } from "./db";
import { requireUser } from "./supabase/server";
import { aiRequest } from "./quota";
import { reserveAI, settleAI } from "./ai-ledger";
import { runCodex } from "./codex-runner";
import { generateText } from "./ai-text";
import { runProject } from "./worker";
import { dateOf, initial, weekday } from "./studio";
import { WEEKDAYS } from "./cadence";
import { updateAI } from "../app/(app)/projects/[id]/ai-actions";
import { runGeneration } from "./generation";

vi.mock("./codex-runner", () => ({ runCodex: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("./supabase/server", () => ({ requireUser: vi.fn() }));
vi.mock("@/lib/project-action", async () => import("./project-action"));
vi.mock("@/lib/ai-providers", async () => import("./ai-providers"));
vi.mock("@/lib/quota", async () => import("./quota"));
vi.mock("@/lib/providers", async () => import("./providers"));
vi.mock("@/lib/db", async () => import("./db"));
vi.mock("@/lib/input", async () => import("./input"));

const login = (userId: string) =>
  vi.mocked(requireUser).mockResolvedValue({ userId } as Awaited<ReturnType<typeof requireUser>>);
const response = () => Response.json({
  stop_reason: "end_turn", usage: { input_tokens: 100, output_tokens: 20 }, content: [{ type: "text", text: "답변" }],
});
describe.runIf(process.env.TEST_LOCAL_DB === "1")("스페이스별 AI 권한과 한도", () => {
  const owner = crypto.randomUUID(), member = crypto.randomUUID();
  const key = "sk-ant-" + crypto.randomUUID();
  const create = { op: "create", key, dollars: "1.25" } as const;
  const send = vi.fn<typeof fetch>();
  let id: string, other: string;
  let pool: ReturnType<typeof db>;
  const request = (user: string | null = member) => db().begin((tx) => aiRequest(tx, id, user, "질문"));
  const ask = (brand: string) => runGeneration({
    id: brand, user: owner, op: "질문", version: 0, text: "다음 글은?", channel: "스레드", reason: "", key: "",
  });

  beforeEach(async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:54322/postgres");
    vi.mocked(runCodex).mockReset();
    vi.stubEnv("MORAK_CODEX_IMAGE", "");
    vi.stubEnv("TOKEN_KEY", "ab".repeat(32));
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubGlobal("fetch", send.mockReset().mockImplementation(async () => response()));
    const sql = db();
    pool = sql;
    for (const user of [owner, member])
      await sql`insert into auth.users(id,email) values(${user},${user + "@example.com"})`;
    const projects = await sql`insert into public.brand(workspace_id,name,features)
      select workspace_id,'시험','서비스' from public.workspace_member cross join generate_series(1,2)
      where user_id=${owner} returning id`;
    id = projects[0].id;
    other = projects[1].id;
    await sql`insert into private.team(brand,person) values(${id},${member})`;
    login(owner);
  });
  afterEach(async () => {
    await db()`delete from public.workspace where id in
      (select workspace_id from public.workspace_member where user_id in (${owner},${member}))`;
    await db()`delete from auth.users where id in (${owner},${member})`;
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  afterAll(async () => { await pool?.end(); });

  test("소유자만 관리하고 팀원은 원문과 사용량을 보지 않고 글을 만든다", async () => {
    login(member);
    expect((await updateAI(id, 0, create)).error).toContain("소유자");
    login(owner);
    expect((await updateAI(id, 0, { ...create, dollars: "-1" })).error).toContain("월 예산");
    expect((await updateAI(id, 0, create)).error).toBe("");
    const [record] = await db()`select secret from private.ai_key where brand=${id}`;
    expect(record.secret).not.toContain(key);
    login(member);
    for (const op of ["budget", "replace", "delete"] as const)
      expect((await updateAI(id, 1, { ...create, op })).error).toContain("소유자");
    await runGeneration({ id, version: 1, user: member, op: "질문", text: "무엇을 쓸까?", channel: "스레드", key: "", reason: "" });
    const team = await loadSpace(id, member), mine = await loadSpace(id, owner);
    expect(team?.ai).toBe(true);
    expect(team?.aiManagement).toBeNull();
    expect(mine?.aiManagement).toMatchObject({ limit: 1250000,
      usage: [{ person: member, requests: 1, spent: 600, held: 0, tokens: 120 }] });
    expect(JSON.stringify([team, mine])).not.toContain(key);
    expect(JSON.stringify([team, mine])).not.toContain(record.secret);
    expect(new Headers(send.mock.calls[0][1]?.headers).get("x-api-key")).toBe(key);
    vi.stubEnv("ANTHROPIC_API_KEY", "old-global");
    vi.stubEnv("CLAUDE_MODEL", "old-global");
    await ask(other);
    expect(send).toHaveBeenCalledTimes(1);
    expect((await loadSpace(other, owner))?.ai).toBe(false);
  });

  test("교체와 삭제는 대기 중인 요청을 막고 이번 달 사용량을 유지한다", async () => {
    await updateAI(id, 0, create);
    const stale = await request();
    await generateText("", {}, stale);
    expect((await updateAI(id, 1, { ...create, op: "replace", key: key + "2" })).error).toBe("");
    await expect(generateText("", {}, stale)).rejects.toThrow("키가 바뀌");
    const fresh = await request();
    await generateText("", {}, fresh);
    expect(new Headers(send.mock.calls[1][1]?.headers).get("x-api-key")).toBe(key + "2");
    expect((await updateAI(id, 2, { op: "delete" })).error).toBe("");
    await expect(generateText("", {}, fresh)).rejects.toThrow("키가 바뀌");
    expect(await request()).toBeUndefined();
    expect((await loadSpace(id, owner))?.aiManagement?.usage[0].spent).toBe(1200);
    expect((await updateAI(id, 3, create)).error).toBe("");
    expect((await loadSpace(id, owner))?.aiManagement?.usage[0].spent).toBe(1200);
    await db()`delete from private.team where brand=${id}`;
    await expect(generateText("", {}, await request())).rejects.toThrow("접근 권한");
    expect(send).toHaveBeenCalledTimes(2);
  });

  test("동시 요청과 응답 유실은 예산을 중복 사용하지 않고 이전 달 보류액은 제외한다", async () => {
    await updateAI(id, 0, { ...create, dollars: "0.10" });
    const team = await request(), auto = await request(null);
    send.mockRejectedValueOnce(Error(key));
    const results = await Promise.allSettled([generateText("", {}, team), generateText("", {}, auto)]);
    expect(results.map((r) => r.status === "rejected" && r.reason.message)).toEqual(
      expect.arrayContaining([expect.stringContaining("보류"), expect.stringContaining("예산")]));
    expect(send).toHaveBeenCalledTimes(1);
    const held = (await loadSpace(id, owner))?.aiManagement?.usage[0].held;
    expect(held).toBeGreaterThan(75000);
    await db()`update private.ai_usage set at=(date_trunc('month', now() at time zone 'Asia/Seoul')
      at time zone 'Asia/Seoul') - interval '1 second' where brand=${id}`;
    send.mockResolvedValueOnce(new Response(null, { status: 401 }));
    await expect(generateText("", {}, auto)).rejects.toThrow("거절");
    await generateText("", {}, auto);
    expect((await loadSpace(id, owner))?.aiManagement?.usage).toEqual([
      { provider: "claude", person: null, spent: 600, held: 0, requests: 2, tokens: 120 },
    ]);
  });

  test("0달러 설정은 수동과 주간 자동 초안을 모두 중지한다", async () => {
    await updateAI(id, 0, create);
    expect((await updateAI(id, 1, { op: "budget", dollars: "0" })).error).toBe("");
    await expect(generateText("", {}, await request())).rejects.toThrow("예산");
    const s = initial();
    s.setup = 0;
    s.cadence.draftDay = WEEKDAYS[weekday(dateOf())];
    await db().begin((tx) => save(tx, id, s));
    await runProject(id);
    const latest = await db().begin((tx) => studio(tx, id));
    expect(latest.s.notices.some((n) => n.text.includes("예산"))).toBe(true);
    expect(latest.s.posts).toHaveLength(0);
    expect(send).not.toHaveBeenCalled();
  });

  test("Codex 전용 환경과 소유자 권한을 검사하고 동시에 온 팀원과 예약 요청을 한 번만 실행한다", async () => {
    const token = crypto.randomUUID();
    const add = { op: "create", provider: "codex", key: token, runs: "1" } as const;
    expect((await updateAI(id, 0, add)).error).toContain("실행 환경");
    vi.stubEnv("MORAK_CODEX_IMAGE", "sha256:" + "a".repeat(64));
    login(member);
    expect((await updateAI(id, 0, add)).error).toContain("소유자");
    login(owner);
    expect((await updateAI(id, 0, { ...add, runs: "1.5" })).error).toContain("정수");
    expect((await updateAI(id, 0, add)).error).toBe("");
    vi.mocked(runCodex).mockResolvedValue({ text: "생성", usage: { input_tokens: 80, output_tokens: 20 } });
    const team = await request(), auto = await request(null);
    const results = await Promise.allSettled([generateText("", {}, team), generateText("", {}, auto)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")?.reason.message).toContain("실행 한도");
    expect(runCodex).toHaveBeenCalledExactlyOnceWith(token, expect.any(String));
    expect(send).not.toHaveBeenCalled();
    const mine = await loadSpace(id, owner);
    expect(mine?.aiManagement).toMatchObject({ runs: 1, usage: [{ provider: "codex", tokens: 100, spent: 0 }] });
    expect(JSON.stringify([mine, await loadSpace(id, member)])).not.toContain(token);
    expect((await updateAI(id, 1, { op: "budget", runs: "2" })).error).toBe("");
    vi.mocked(runCodex).mockRejectedValueOnce(Error(token));
    await expect(generateText("", {}, team)).rejects.toThrow("1회");
    await expect(generateText("", {}, auto)).rejects.toThrow("실행 한도");
    expect(runCodex).toHaveBeenCalledTimes(2);
    expect(send).not.toHaveBeenCalled();
  });

  test("Claude에서 OpenAI로 바꾸면 이전 요청을 막고 두 서비스의 API 비용을 함께 센다", async () => {
    const openKey = "sk-proj-" + crypto.randomUUID();
    await updateAI(id, 0, create);
    const stale = await request();
    await generateText("", {}, stale);
    expect((await updateAI(id, 1, { ...create, provider: "openai", op: "replace" })).error).toContain("형식");
    expect((await updateAI(id, 1, { ...create, key: openKey, provider: "openai", op: "replace" })).error).toBe("");
    await expect(generateText("", {}, stale)).rejects.toThrow("바뀌");
    send.mockResolvedValueOnce(Response.json({
      status: "completed",
      usage: { input_tokens: 200, input_tokens_details: { cached_tokens: 100 }, output_tokens: 10 },
      output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text: "결과" }] }],
    }));
    expect(await generateText("질문", {}, await request())).toBe("결과");
    const [url, init] = send.mock.calls[1];
    expect(url).toBe("https://api.openai.com/v1/responses");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer " + openKey);
    expect(new Headers(init?.headers).has("x-api-key")).toBe(false);
    expect(JSON.parse(String(init?.body))).toMatchObject({ store: false, max_output_tokens: 5000 });
    const usage = (await loadSpace(id, owner))?.aiManagement?.usage;
    expect(usage).toMatchObject([{ provider: "claude", spent: 600 }, { provider: "openai", spent: 128 }]);
    await updateAI(id, 2, { op: "budget", dollars: "0" });
    await expect(generateText("", {}, await request())).rejects.toThrow("예산");
    expect(send).toHaveBeenCalledTimes(2);
  });

  test("여섯 개 뒤에 한도에 닿아도 앞 묶음은 저장하고 남은 시간만 다시 만든다", async () => {
    vi.stubEnv("MORAK_CODEX_IMAGE", "sha256:" + "b".repeat(64));
    const s = structuredClone(initial());
    s.setup = 0;
    s.cadence.channels.스레드 = { days: [...WEEKDAYS], perDay: 1 };
    s.cadence.channels.인스타그램 = { days: [], perDay: 1 };
    await db().begin((tx) => save(tx, id, s));
    await updateAI(id, 1, { op: "create", provider: "codex", key: crypto.randomUUID(), runs: "1" });
    const call = (version: number, op = "일주일 초안") => runGeneration({
      id, user: member, version, op, text: "", reason: "", channel: "스레드", key: "",
    });
    const batch = (prefix: string, n: number) => ({
      text: JSON.stringify(Array.from({ length: n }, (_, i) => prefix + i)), usage: { input_tokens: 50, output_tokens: 50 },
    });
    vi.mocked(runCodex).mockResolvedValueOnce(batch("첫 묶음", 6)).mockResolvedValueOnce(batch("나머지", 1))
      .mockResolvedValueOnce(batch("수정", 6));
    expect((await call(2)).message).toContain("1개는 처리하지 못했습니다");
    expect((await loadSpace(id, owner))?.s.posts).toHaveLength(6);
    await updateAI(id, 3, { op: "budget", runs: "3" });
    expect((await call(4)).message).toContain("1개를 만들었습니다");
    const complete = (await loadSpace(id, owner))!.s.posts;
    expect(complete).toHaveLength(7);
    expect((await call(5, "모두 다시 만들기")).message).toContain("1개는 처리하지 못했습니다");
    const after = (await loadSpace(id, owner))!.s.posts;
    expect(after[0].text).toBe("수정0");
    expect(after[6]).toEqual(complete[6]);
    expect(runCodex).toHaveBeenCalledTimes(3);
  });

  test("다른 프로젝트의 Codex 실행이 두 개면 한도를 쓰기 전에 차단한다", async () => {
    vi.stubEnv("MORAK_CODEX_IMAGE", "sha256:" + "a".repeat(64));
    await updateAI(id, 0, { op: "create", provider: "codex", key: crypto.randomUUID(), runs: "1" });
    await db()`insert into private.ai_usage(brand,provider,operation,model,micro_usd)
      select ${other},'codex','테스트','codex-default',0 from generate_series(1,2)`;
    await expect(generateText("", {}, await request())).rejects.toThrow("다른 요청");
    expect((await loadSpace(id, owner))?.aiManagement?.usage).toHaveLength(0);
    expect(runCodex).not.toHaveBeenCalled();
  });

  test("잘린 Claude 응답은 비용만 정산하고 답변으로 쓰지 않는다", async () => {
    await updateAI(id, 0, create);
    send.mockResolvedValueOnce(Response.json({ stop_reason: "max_tokens", usage: { input_tokens: 10, output_tokens: 10 },
      content: [{ type: "text", text: "미완성 문장" }] }));
    await expect(generateText("", {}, await request())).rejects.toThrow("끝내지 못했습니다");
    expect((await loadSpace(id, owner))?.aiManagement?.usage[0].spent).toBe(180);
  });

  test("세 프로젝트가 동시에 Codex 실행을 요청하면 두 곳만 횟수를 쓰고 종료 후 새 요청이 들어간다", async () => {
    vi.stubEnv("MORAK_CODEX_IMAGE", "sha256:" + "a".repeat(64));
    const [third] = await db()`insert into public.brand(workspace_id,name,features)
      select workspace_id,'동시 실행 시험','서비스' from public.brand where id=${id} returning id`;
    const requests = await Promise.all([id, other, third.id].map(async (brand) => {
      await updateAI(brand, 0, { op: "create", provider: "codex", key: crypto.randomUUID(), runs: "1" });
      return (await db().begin((tx) => aiRequest(tx, brand, owner, "질문")))!;
    }));
    const outcomes = await Promise.allSettled(requests.map((req) => reserveAI(req, "본문")));
    const success = outcomes.filter((r) => r.status === "fulfilled");
    expect(success).toHaveLength(2);
    const index = outcomes.findIndex((r) => r.status === "rejected");
    expect((await loadSpace(requests[index].brand, owner))?.aiManagement?.usage).toHaveLength(0);
    await settleAI(success[0].value.id, "codex", false, { input_tokens: 12, output_tokens: 5 });
    await expect(reserveAI(requests[index], "다시 요청")).resolves.toHaveProperty("id");
  });
});
