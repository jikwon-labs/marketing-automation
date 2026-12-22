import { vi, expect, test } from "vitest";
import { db, studio, save } from "./db";
import { runProject } from "./worker";
import { initial, emptyContent, dateOf, day } from "./studio";
import { publish, privateReply } from "./providers";

vi.mock("server-only", () => ({}));
vi.mock("./providers", () => ({
  privateReply: vi.fn(async () => "발송됨"),
  publish: vi.fn(async () => ({ status: "확인 불가" })),
  tokenFor: async () => "test",
  isGoogle: () => false,
  social: async () => [],
}));

test.runIf(process.env.TEST_LOCAL_DB === "1")(
  "여러 워커가 동시에 돌아도 한 번만 시도하고 확인 불가는 재시도하지 않는다",
  async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://postgres:postgres@127.0.0.1:54322/postgres");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("WEBHOOK_VERIFY_TOKEN", "test");
    const sql = db();
    const [workspace] = await sql`insert into public.workspace default values returning id`;
    try {
      const [b] =
        await sql`insert into public.brand(workspace_id,name,features) values(${workspace.id},'자동 시험','내용') returning id`;
      const s = initial();
      s.rule = { remote: workspace.id, keyword: "안내", message: "승인한 문구", since: new Date(Date.now() - day).toISOString() };
      await sql`insert into private.connection(brand,provider,remote,handle,secret,scopes,expires) values(${b.id},'instagram',${workspace.id},'test','fake','',now()+interval '1 day')`;
      await sql`insert into private.inbox(brand,remote,provider,event,kind,sender,sender_id,body,category,reply)
        select ${b.id},${workspace.id},'instagram',sender,'댓글',sender,sender,'안내','기타','' from unnest(array['allowed','blocked']) sender`;
      await sql`insert into private.opt_out(remote,sender_id) values(${workspace.id},'blocked')`;

      s.cadence.channels.스레드 = { days: [], perDay: 1 };
      s.cadence.channels.인스타그램 = { days: [], perDay: 1 };
      s.posts.push({
        ...emptyContent(dateOf(Date.now() - day * 2)),
        id: crypto.randomUUID(),
        text: "시험",
        status: "예약",
        history: [],
        revision: 0,
        account: "acct",
        author: "system",
        why: "",
        source: "",
      });
      await sql.begin(async (tx) => {
        await save(tx, b.id, s);
      });
      await sql`insert into private.connection(brand,provider,remote,handle,secret,scopes,expires) values(${b.id},'threads','acct','test','fake','',now()+interval '1 day')`;
      await Promise.all([runProject(b.id), runProject(b.id)]);
      await runProject(b.id);
      const data = await sql.begin(async (tx) => studio(tx, b.id));
      expect(privateReply).toHaveBeenCalledTimes(1);
      expect(privateReply).toHaveBeenCalledWith(workspace.id, "test", "allowed", "승인한 문구");
      expect(publish).toHaveBeenCalledTimes(1);
      expect(data.s.posts[0].status).toBe("확인 불가");
    } finally {
      await sql`delete from private.opt_out where remote=${workspace.id}`;
      await sql`delete from private.private_reply where remote=${workspace.id}`;
      await sql`delete from public.workspace where id=${workspace.id}`;
      await sql.end();
      vi.unstubAllEnvs();
    }
  },
);
