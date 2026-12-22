"use server";
import { cookies } from "next/headers";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { activity, save, type Tx } from "@/lib/db";
import { ensure, InputError } from "@/lib/input";
import { withProject } from "@/lib/project-action";
import { adsReady, createPaused, instagramActor, loginUrl, numericId, verifyBudget, type Account } from "@/lib/ads";
import { finish, refreshAds, reserve } from "@/lib/ads-worker";

async function account(sql: Tx, id: string) {
  const [a] = await sql<Account[]>`select * from private.ad_account where brand=${id}`;
  ensure(a, "광고 계정을 먼저 연결해 주세요.");
  return a;
}
export async function adsPanel(id: string, version: number) {
  return withProject(id, version, async ({ sql }) => {
    const [a] = await sql<(Pick<Account, "remote" | "currency" | "rules" | "campaigns"> &
      { name: string; expires: string; synced: string | null; problem: string | null })[]>
      `select remote,currency,name,rules,campaigns,expires::text,synced::text,problem from private.ad_account where brand=${id}`;
    const history = await sql<{ operation: string; outcome: string; reason: string; at: string; result: string | null }[]>
      `select operation,outcome,reason,created::text as at,result from private.ad_action
      where brand=${id} and remote=${a?.remote ?? ""} order by created desc limit 20`;
    return { ready: adsReady(), account: a ?? null, history: [...history] };
  });
}

const amount = z.coerce.number().int().min(0).max(1e10);

export async function changeAds(id: string, version: number, action: string, form: FormData): Promise<{ message: string; url?: string }> {
  try {
    if (action === "연결") {
      const remote = numericId.parse(form.get("remote"));
      const user = await withProject(id, version, async ({ user }) => user, true);
      const state = crypto.randomUUID();
      const url = loginUrl(state);
      (await cookies()).set("morak-ads", [state, id, user, remote, version].join("."), {
        path: "/connect/ads/callback", httpOnly: true, sameSite: "lax", maxAge: 600, secure: process.env.APP_URL!.startsWith("https:"),
      });
      return { message: "Facebook으로 이동합니다.", url };
    }
    if (action === "해제" || action === "규칙") {
      await withProject(id, version, async ({ sql, user, s }) => {
        const a = await account(sql, id);
        if (action === "해제") await sql`delete from private.ad_account where brand=${id}`;
        else {
          const campaign = numericId.parse(form.get("campaign"));
          ensure(a.currency === "KRW" && a.campaigns.some((c) => c.id === campaign));
          const budget = amount.parse(form.get("budget"));
          const cost = amount.parse(form.get("cost"));
          if (budget || cost) a.rules[campaign] = { budget, cost };
          else delete a.rules[campaign];
          await sql`update private.ad_account set rules=${JSON.stringify(a.rules)}::text::jsonb where brand=${id}`;
        }
        await activity(sql, id, user, "광고 " + action);
        await save(sql, id, s);
      }, true);
      revalidatePath("/projects/" + id);
      return { message: action === "해제" ? "광고 계정 연결을 해제했습니다." : "정지 기준을 저장했습니다." };
    }
    const a = await withProject(id, version, async ({ sql }) => account(sql, id), true);
    if (action === "조회") {
      await refreshAds(a, false);
      return { message: "아래에서 조회 결과를 확인하세요." };
    }
    ensure(action === "생성");
    const set = numericId.parse(form.get("set"));
    const page = numericId.parse(form.get("page"));
    const budget = amount.parse(form.get("budget"));
    const key = z.uuid().parse(form.get("post"));
    const { cap, handle } = await withProject(id, version, async ({ s, sql }) => {
      const p = s.posts.find((p) => p.id === key);
      ensure(p?.account && p.channel === "인스타그램" && p.status === "게시됨" && p.snapshot,
        "성과가 집계된 인스타그램 게시물을 선택해 주세요.");
      const [ig] = await sql<{ handle: string }[]>`select handle from private.connection
        where brand=${id} and provider='instagram' and remote=${p.account} and problem is null`;
      ensure(ig, "게시한 인스타그램 계정을 다시 연결해 주세요.");
      return { cap: s.budget ?? 0, handle: ig.handle };
    }, true);
    const actor = await instagramActor(a, handle);
    await verifyBudget(a, set, cap, budget);
    const { media, target } = await withProject(id, version, async ({ sql, s }) => {
      ensure((await account(sql, id)).secret === a.secret && budget <= (s.budget ?? 0));
      const p = s.posts.find((p) => p.id === key);
      ensure(p?.channel === "인스타그램" && p.status === "게시됨" && p.snapshot, "성과가 집계된 인스타그램 게시물을 선택해 주세요.");
      const media = numericId.parse(p.remote);
      const target = set + ":" + media;
      ensure(await reserve(sql, a, "생성", target, "게시물 " + media + " · 세트 " + set + " · 일 " + budget + "원"),
        "이미 생성을 요청했습니다. 광고 관리자에서 확인해 주세요.");
      return { media, target };
    }, true);
    const outcome = await finish(a, "생성", target, () => createPaused(a, set, page, actor, media));
    return { message: outcome === "성공" ? "광고를 일시정지 상태로 만들었습니다." : "광고 생성 " + outcome + " · 광고 관리자에서 확인해 주세요." };
  } catch (e) {
    return { message: e instanceof InputError ? e.message : "입력한 번호, 일 예산과 광고 앱 권한을 확인해 주세요." };
  }
}
