"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { db, access, studio, save, activity, type Tx } from "@/lib/db";
import {
  channels,
  clearDelivery,
  projectSource,
  cadenceSource,
  topics,
  providers,
  providerOf,
  issues,
  instant,
  notify,
  kst,
  day,
  dateOf,
  type Post,
  type Content,
} from "@/lib/studio";
import { ensure, InputError, note, report } from "@/lib/planner";
import { generationActions, runGeneration } from "@/lib/generation";
import { WEEKDAYS } from "@/lib/cadence";
import { changeEventSource, matchesEvent, promotionIssue } from "@/lib/promotion";
import { sameSlot } from "@/lib/slot";
import { parseProject } from "@/lib/project-input";

const image = z.union([z.literal(""), z.string().regex(/^\/media\/[a-f0-9-]{36}$/)]);
const content = z.object({
  text: z.string().max(6000),
  image,
  images: z.array(z.object({ image: z.string().regex(/^\/media\/[a-f0-9-]{36}$/), alt: z.string().max(500) })).max(20).optional(),
  video: z.uuid().optional(),
  channel: z.enum(channels),
  date: z.iso.date(),
  time: z.iso.time({ precision: -1 }),
  alt: z.string().max(500),
  kind: z.string().trim().min(1).max(60),
  ai: z.boolean(),
  thread: z
    .object({
      topic: z.string().trim().max(50).optional(),
      poll: z.string().max(400).optional(),
      approveReplies: z.boolean().optional(),
      ghost: z.boolean().optional(),
      story: z.boolean().optional(),
      spoiler: z.boolean().optional(),
      reply: z.enum(["everyone", "accounts_you_follow", "mentioned_only"]).optional(),
    })
    .optional(),
});
const plan = z.object({
  days: z
    .array(z.enum(WEEKDAYS))
    .max(7)
    .transform((a) => [...new Set(a)]),
  perDay: z.number().int().min(1).max(3),
});
const cadence = z.object({ channels: z.object({ 스레드: plan, 인스타그램: plan }), draftDay: z.enum(WEEKDAYS) });
async function verifyImage(sql: Tx, id: string, url: string) {
  if (url)
    ensure(
      (await sql`select 1 from private.asset where brand=${id} and id=${url.slice(7)}`).length,
      "이미지를 다시 등록해 주세요.",
    );
}
async function verifyMedia(sql: Tx, id: string, c: Content) {
  await verifyImage(sql, id, c.image);
  if (c.images?.length) {
    ensure(c.image === c.images[0].image && c.alt === c.images[0].alt);
    for (const item of c.images.slice(1)) await verifyImage(sql, id, item.image);
  }
  if (c.video) {
    ensure(!c.image && !c.images?.length);
    ensure((await sql`select 1 from private.video where brand=${id} and id=${c.video} and ready`).length,
      "동영상 업로드를 확인해 주세요.");
  }
}
export async function autosave(id: string, data: Content) {
  const { userId } = await requireUser();
  return db().begin(async (sql) => {
    if (!(await access(sql, z.uuid().parse(id), userId))) return false;
    const c = content.parse(data);
    await verifyMedia(sql, id, c);
    await sql`insert into private.personal(brand,person,draft) values(${id},${userId},${JSON.stringify(c)}::text::jsonb) on conflict(brand,person) do update set draft=excluded.draft`;
    return true;
  });
}
export async function change(id: string, version: number, op: string, form: FormData) {
  const { userId: user } = await requireUser();
  try {
    const get = (name: string, max = 2000) =>
      z
        .string()
        .trim()
        .max(max)
        .parse(form.get(name) ?? "");
    const key = get("id", 60);
    const text = get("text", 5000);
    const kind = get("kind", 60);
    const reason = get("reason", 500);
    z.uuid().parse(id);
    if (generationActions.includes(op)) {
      const result = await runGeneration({
        id,
        user,
        op,
        version,
        key,
        text,
        reason,
        channel: z.enum(channels).parse(get("channel") || "스레드"),
      });
      revalidatePath("/", "layout");
      return { ...result, error: false };
    }
    const outcome = await db().begin(async (sql) => {
      const b = await access(sql, id, user, true);
      ensure(b, "프로젝트 접근 권한이 없습니다.");
      const { s, version: current } = await studio(sql, id);
      const owner = () => ensure(b.owner, "소유자만 할 수 있습니다.");
      const provider = () => z.enum(providers).parse(get("provider"));
      let savedSource: string | undefined;
      let log = op,
        detail: unknown = null,
        next = "",
        message = "저장했습니다.";
      if (op === "읽음") {
        await sql`insert into private.personal(brand,person,seen) values(${id},${user},now()) on conflict(brand,person) do update set seen=now()`;
        return { message: "", next };
      }
      if (op === "계정 설정") {
        const email = form.has("enabled") ? z.email().parse(get("email")).toLowerCase() : "";
        const projects = z.array(z.uuid()).parse(form.getAll("projects"));
        const selected = z.array(z.enum(topics)).parse(form.getAll("topics"));
        ensure(!email || (projects.length && selected.length), "메일 받을 프로젝트와 항목을 선택해 주세요.");
        await sql`insert into private.profile(person,name,display,email,projects,topics) values(${user},${get("name", 40)},${get("display", 40)},${email},${sql.array(projects)}::uuid[],${sql.array(selected)}) on conflict(person) do update set name=excluded.name,display=excluded.display,email=excluded.email,projects=excluded.projects,topics=excluded.topics`;
        return { message, next };
      }
      const post = s.posts.find((p) => p.id === key);
      const draft = () => {
        ensure(post?.status === "초안", "이미 처리한 초안입니다.");
        return post;
      };
      const editing = ["예약", "지금 게시", "초안 저장", "직접 하기"].includes(op);
      if (version !== current && !editing)
        throw new InputError("프로젝트 내용이 바뀌었습니다. 바뀐 내용을 확인한 뒤 다시 시도해 주세요.");
      const amount = (k: string) => z.coerce.number().int().min(0).max(1e10).parse(get(k));
      const activeSum = () => s.campaigns?.reduce((total, a) => total + (a.active ? a.budget : 0), 0) ?? 0;
      const destinations = await sql<
        { provider: string; remote: string; problem: string | null }[]
      >`select provider,remote,problem from private.connection where brand=${id}`;
      function updateEvent(previous: string, updated: string, noteId?: string) {
        if (previous === updated) return;
        const count = changeEventSource(s, previous, updated, dateOf(), noteId);
        if (count) {
          message = "일정이 바뀌어 관련 글 " + count + "개를 다시 확인해야 합니다. 예약한 글은 초안으로 돌렸습니다.";
          notify(s, "초안", message, "drafts");
        }
      }
      function schedule(p: Post, allow = false, now = false) {
        const account = destinations.find((a) => a.provider === providerOf(p.channel) && !a.problem);
        const warning = promotionIssue(p, Date.now(), now);
        ensure(!warning, warning);
        ensure(!issues(p, s.banned).length, issues(p, s.banned)[0]?.message);
        ensure(now || instant(p) > Date.now(), "지금보다 늦은 시간을 선택해 주세요.");
        ensure(
          allow ||
            !s.posts.some(
              (other) => p.id !== other.id && ["예약", "게시 중", "직접 하기"].includes(other.status) && sameSlot(other, p),
            ),
          "같은 시간에 다른 예약이 생겼습니다. 확인한 뒤 다시 예약해 주세요.",
        );
        ensure(!now || account, "지금 게시하려면 계정을 연결해 주세요.");
        p.status = op === "직접 하기" ? "직접 하기" : "예약";
        p.author = user;
        p.account = account?.remote;
        p.error = undefined;
        if (!account && p.status === "예약") message = "일정을 저장했습니다. 계정 연결 후 캘린더에서 다시 승인해 주세요.";
      }
      if (editing) {
        const c = content.parse(JSON.parse(get("content", 36000)));
        if (c.channel === "인스타그램") delete c.thread;
        if (c.thread?.story) ensure(process.env.THREADS_EXTRAS === "1", "스토리 공유에 필요한 추가 기능 설정을 확인해 주세요.");
        await verifyMedia(sql, id, c);
        ensure(c.text.trim(), "내용을 입력해 주세요.");
        if (!key && version !== current && !s.posts.some((q) => q.status === "예약" && sameSlot(q, c)))
          throw new InputError("팀에서 변경한 내용이 있습니다. 게시할 계정을 다시 확인해 주세요.");
        if (key)
          ensure(
            post && ["초안", "예약", "직접 하기", "실패"].includes(post.status) && version === current,
            "글이 바뀌었습니다. 최신 내용을 확인해 주세요.",
          );
        const p: Post = post ?? {
          ...c,
          status: "초안",
          id: crypto.randomUUID(),
          author: user,
          revision: 0,
          source: "직접 작성",
          why: "직접 작성",
          history: [],
        };
        detail = { id: p.id, before: post ? { ...post } : null, after: c };
        if (post && post.text !== c.text && post.status === "초안") {
          const old = post.text.split("\n")[0],
            updated = c.text.split("\n")[0];
          if (old !== updated)
            (s.suggestions ??= []).unshift(
              note(
                user,
                "표현",
                "‘" + old.slice(0, 80) + "’ 대신 ‘" + updated.slice(0, 80) + "’처럼 쓴다.",
                "초안 첫 문장 수정",
              ),
            );
        }
        if (p.eventReview && c.text !== p.text && (!p.event || matchesEvent(c.text, p.event))) p.eventReview = false;
        Object.assign(p, c, { images: c.images, video: c.video, thread: c.thread });
        clearDelivery(p);
        if (op === "초안 저장") {
          p.status = "초안";
          next = "drafts";
        } else {
          if (op === "지금 게시") {
            ensure(process.env.CRON_SECRET && !s.paused, "자동 게시가 켜져 있는지, 게시를 일시정지하지 않았는지 확인해 주세요.");
            const at = kst();
            p.date = at.slice(0, 10);
            p.time = at.slice(11);
          }
          schedule(p, version === current && get("allow") === "1", op === "지금 게시");
          notify(s, "예약", p.channel + " " + p.date + " " + p.time + " · " + p.text.slice(0, 40), "calendar");
          next = "calendar";
        }
        if (!post) {
          s.posts.unshift(p);
          await sql`update private.personal set draft=null where brand=${id} and person=${user}`;
        }
      } else
        switch (op) {
          case "예산 설정":
            owner();
            ensure(amount("budget") >= activeSum(), "예산 상한은 현재 집행 중인 광고 예산의 합계보다 낮게 설정할 수 없습니다.");
            s.budget = amount("budget");
            break;
          case "광고 계획": {
            owner();
            const budget = amount("budget");
            ensure(
              text && budget > 0 && budget <= (s.budget ?? 0) && amount("goal") > 0,
              "광고 이름, 하루 예산과 전환당 비용 목표를 입력해 주세요. 예산은 상한 이내로, 목표 비용은 0원보다 높게 설정해 주세요.",
            );
            (s.campaigns ??= []).unshift({
              id: crypto.randomUUID(),
              name: text,
              budget,
              goal: amount("goal"),
              spent: 0,
              results: 0,
              active: false,
            });
            break;
          }
          case "광고 기록":
          case "상태 전환": {
            owner();
            const ad = s.campaigns?.find((a) => a.id === key);
            ensure(ad);
            if (op === "광고 기록")
              Object.assign(ad, { date: dateOf(), spent: amount("spent"), results: amount("results") });
            else {
              ad.active = !ad.active;
              ensure(activeSum() <= (s.budget ?? 0), "하루 예산 상한을 초과합니다.");
            }
            break;
          }
          case "협업 추가": {
            ensure(text);
            const url = new URL(z.httpUrl().parse(get("url")));
            const token = crypto.randomUUID();
            const code = token.slice(0, 8).toUpperCase();
            url.searchParams.set("utm_source", "creator");
            url.searchParams.set("utm_campaign", b.name);
            url.searchParams.set("utm_content", token);
            url.searchParams.set("code", code);
            await sql`insert into private.tracking(id,brand,destination,label) values(${token},${id},${url.href},${text})`;
            (s.creators ??= []).unshift({ name: text, id: token, code, url: url.href, text: "", stage: "후보" });
            break;
          }
          case "협업 변경": {
            const c = s.creators?.find((c) => c.id === key);
            ensure(c);
            c.stage = kind;
            c.text = text;
            break;
          }
          case "제안 삭제":
            s.suggestions = s.suggestions?.filter((n) => n.id !== key);
            break;
          case "미리보기 공유": {
            owner();
            const p = draft();
            await sql`delete from private.preview where brand=${id} and post=${key}`;
            const media = form.has("attachments")
              ? { images: p.images?.length ? p.images : p.image ? [{ image: p.image, alt: p.alt }] : [], video: p.video }
              : null;
            await sql`insert into private.preview(brand,post,body,media)
              values(${id},${key},${p.text},${JSON.stringify(media)}::text::jsonb)`;
            break;
          }
          case "공유 중지":
            owner();
            await sql`delete from private.preview where brand=${id} and post=${key}`;
            break;
          case "답글 저장":
            ensure(text);
            await sql`update private.inbox set reply=${text} where brand=${id} and id=${key}`;
            break;
          case "응답 처리":
            await sql`update private.inbox set resolved=not resolved where brand=${id} and id=${key}`;
            break;
          case "첫 설정": {
            owner();
            for (const [field, label] of [
              ["story", "개발 비하인드"],
              ["feedback", "사용자 피드백"],
            ])
              if (get(field)) s.notes.unshift(note(user, label, get(field)));
            s.setup = z.coerce.number().int().min(0).max(4).parse(get("step"));
            break;
          }
          case "제외":
            ensure(reason, "제외 사유를 입력해 주세요.");
            draft().reason = reason;
            draft().status = "제외";
            detail = { key, reason };
            break;
          case "되살리기":
            ensure(post?.status === "제외");
            post.status = "초안";
            post.reason = undefined;
            break;
          case "되돌리기": {
            const p = draft();
            ensure(p.history.length);
            p.text = p.history.pop()!;
            p.tone = "";
            break;
          }
          case "묶음 승인": {
            const ids = z.array(z.uuid()).min(1).parse(form.getAll("posts"));
            for (const pid of ids) {
              const p = s.posts.find((p) => p.id === pid);
              ensure(p?.status === "초안");
              schedule(p);
            }
            detail = ids;
            next = "calendar";
            break;
          }
          case "예약 취소":
            ensure(post && ["예약", "직접 하기", "실패"].includes(post.status));
            post.status = "초안";
            clearDelivery(post);
            break;
          case "게시 확인":
          case "미게시 확인": {
            ensure(post && ["확인 불가", "직접 하기"].includes(post.status));
            post.status = op === "게시 확인" ? "게시됨" : "초안";
            post.error = undefined;
            if (post.status === "게시됨") {
              post.published = new Date().toISOString();
              post.author = user;
            } else {
              delete post.remote;
              clearDelivery(post);
            }
            break;
          }
          case "수치 기록": {
            ensure(post?.published);
            const num = (n: string) => z.coerce.number().int().nonnegative().parse(get(n));
            post.latest = { views: num("views"), replies: num("replies"), at: new Date().toISOString() };
            if (Date.now() - Date.parse(post.published) >= day * 3 && !post.snapshot) post.snapshot = post.latest;
            break;
          }
          case "소재 저장":
          case "메모리 저장":
          case "전략 채택": {
            ensure(text && kind);
            const img = image.parse(get("image"));
            await verifyImage(sql, id, img);
            const list = op === "소재 저장" ? s.notes : op === "전략 채택" ? s.strategies : s.memory;
            const existing = list.find((n) => n.id === key);
            if (existing && op === "소재 저장") updateEvent(existing.text, text, existing.id);
            if (existing)
              Object.assign(existing, { kind, text, image: img, reason, editor: user, updated: new Date().toISOString() });
            else list.unshift(note(user, kind, text, reason, img));
            if (op === "메모리 저장" && key) s.suggestions = s.suggestions?.filter((n) => n.id !== key);
            break;
          }
          case "소재 삭제":
            s.notes = s.notes.filter((n) => n.id !== key);
            break;
          case "메모리 삭제":
            s.memory = s.memory.filter((n) => n.id !== key);
            break;
          case "리포트": {
            const end = Date.now();
            const days = kind === "분기" ? 90 : 30;
            s.reports.unshift(note(user, kind, report(s, end - days * day, end)));
            break;
          }
          case "게시 주기":
            owner();
            s.cadence = cadence.parse(JSON.parse(get("cadence")));
            s.start = z.coerce.number().int().min(0).max(15).parse(get("start"));
            savedSource = cadenceSource(s);
            break;
          case "프로젝트 수정": {
            owner();
            const input = parseProject(form);
            ensure(input.ok, "프로젝트 이름과 설명을 확인해 주세요.");
            const { name, features, mood, link } = input.data;
            if (features !== b.features) {
              updateEvent(b.features, features);
              s.featuresDate = dateOf();
            }
            s.banned = get("banned", 500);
            s.logo = image.parse(get("logo"));
            await verifyImage(sql, id, s.logo);
            s.brandColor = z
              .string()
              .regex(/^#[a-f0-9]{6}$/i)
              .parse(get("color"));
            s.typeface = get("font", 60);
            savedSource = projectSource({ name, features, mood }, s);
            await sql`update public.brand set name=${name},features=${features},mood=${mood},link_url=${link} where id=${id}`;
            break;
          }
          case "프로젝트 삭제":
            owner();
            ensure(form.get("name") === b.name, "프로젝트 이름이 다릅니다.");
            ensure(!s.posts.some((p) => p.status === "게시 중"), "게시 중인 글이 있습니다.");
            await sql`delete from public.brand where id=${id}`;
            return { next: "/", message: "" };
          case "초대": {
            owner();
            const email = z.email().parse(get("email")).toLowerCase();
            await sql`insert into private.invite(brand,email) values(${id},${email}) on conflict(brand,email) do update set token=gen_random_uuid(),expires=excluded.expires`;
            message = "초대 링크를 복사해 전달해 주세요.";
            break;
          }
          case "초대 취소":
            owner();
            await sql`delete from private.invite where brand=${id} and token=${key}`;
            break;
          case "팀원 제외":
            owner();
            await sql`delete from private.team where brand=${id} and person=${key}`;
            await sql`delete from private.personal where brand=${id} and person=${key}`;
            break;
          case "비공개 답장 승인": {
            owner();
            const account = destinations.find((a) => a.provider === "instagram" && !a.problem);
            ensure(
              account && process.env.WEBHOOK_VERIFY_TOKEN && form.has("approve") && text && text.length <= 500 && kind,
              "계정 연결, 키워드, 사전 승인 여부를 확인해 주세요.",
            );
            s.rule = { remote: account.remote, keyword: kind, message: text, since: new Date().toISOString() };
            break;
          }
          case "답장 중지":
            owner();
            delete s.rule;
            break;
          case "수신거부": {
            owner();
            const rows =
              await sql`insert into private.opt_out(remote,sender_id) select remote,sender_id from private.inbox where brand=${id} and id=${key} and provider='instagram' and sender_id is not null on conflict do nothing returning remote`;
            ensure(rows.length, "보낸 사람을 확인할 수 없습니다.");
            break;
          }
          case "일시정지":
            owner();
            s.paused = !s.paused;
            log = s.paused ? "전체 예약 정지" : "예약 재개";
            break;
          case "연결 해제": {
            owner();
            const prov = provider();
            await sql`delete from private.connection where brand=${id} and provider=${prov}`;
            delete s.dashboard[prov];
            delete s.ages?.[prov];
            delete s.audience[prov];
            delete s.auto[prov];
            if (prov === "instagram") delete s.rule;
            for (const p of s.posts) if (providerOf(p.channel) === prov && p.status === "예약") clearDelivery(p);
            break;
          }
          case "자동 발행": {
            owner();
            const prov = provider();
            s.auto[prov] = !s.auto[prov];
            break;
          }
          case "키워드 설정":
            owner();
            s.watch = get("text", 80);
            s.lastSync = undefined;
            break;
          case "분석 대상": {
            owner();
            ensure(text.length <= 300 && text);
            if (provider() === "ga4") ensure(/^\d+$/.test(text));
            s.targets[provider()] = text;
            delete s.dashboard[provider()];
            s.lastSync = undefined;
            break;
          }
          case "링크 추가": {
            const url = new URL(z.httpUrl().parse(get("url")));
            ensure(kind && !url.username && !url.password);
            const token = crypto.randomUUID();
            url.searchParams.set("utm_content", token);
            url.searchParams.set("utm_medium", "social");
            url.searchParams.set("utm_campaign", b.name);
            url.searchParams.set("utm_source", get("channel") === "스레드" ? "threads" : "instagram");
            await sql`insert into private.tracking(id,brand,destination,label,listed) values(${token},${id},${url.href},${kind},${form.has("listed")})`;
            break;
          }
          case "링크 삭제":
            await sql`select 1 from private.tracking where brand=${id} and id=${key} for update`;
            ensure(!(await sql`select 1 from private.revenue where brand=${id} and link=${key} limit 1`).length,
              "서버에서 확인한 결제나 환불 내역이 있는 링크는 삭제할 수 없습니다.");
            await sql`delete from private.tracking where brand=${id} and id=${key}`;
            break;
          case "피드 추가":
            owner();
            ensure(s.feeds.length < 10);
            s.feeds = [...new Set([...s.feeds, z.url({ protocol: /^https$/ }).parse(get("url"))])];
            s.lastSync = undefined;
            break;
          case "피드 삭제":
            owner();
            s.feeds = s.feeds.filter((url) => url !== text);
            break;
          default:
            throw new InputError("지원하지 않는 요청입니다.");
        }
      await sql`delete from private.preview where brand=${id} and post<>all(${sql.array(s.posts.filter((p) => p.status === "초안").map((p) => p.id))}::uuid[])`;
      await save(sql, id, s);
      await activity(sql, id, user, log, detail ?? { key });
      return { next, message, savedSource };
    });
    revalidatePath("/", "layout");
    return { ...outcome, error: false };
  } catch (e) {
    revalidatePath("/projects/" + id);
    return {
      next: "",
      error: true,
      message:
        e instanceof InputError
          ? e.message
          : e instanceof z.ZodError
            ? "입력 형식을 확인해 주세요."
            : "처리하지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.",
    };
  }
}
