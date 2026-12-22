import "server-only";
import { createHash } from "node:crypto";
import { db, activity, studio, save } from "./db";
import {
  type Brand,
  type Studio,
  providerOf,
  kindLabel,
  instant,
  issues,
  notify,
  channels,
  day,
  dateOf,
  streak,
  weekday,
  addDays,
} from "./studio";
import { promotionIssue } from "./promotion";
import { aiRequest, type AiRequest } from "./quota";
import { InputError } from "./input";
import { generate, note, observation, report } from "./planner";
import { WEEKDAYS } from "./cadence";
import { syncAds } from "./ads-worker";
import { readFeed } from "./feeds";
import {
  type Connection,
  tokenFor,
  metrics,
  google,
  privateReply,
  searchThreads,
  social,
  isGoogle,
  publish,
  ApiError,
  TemporaryTokenError,
} from "./providers";

async function claim(id: string) {
  return db().begin(async (sql) => {
    await sql`select 1 from public.brand where id=${id} for update`;
    const { s } = await studio(sql, id);
    const now = Date.now();
    let changed = false;
    for (const p of s.posts) {
      if (p.status === "게시 중" && p.started && Date.parse(p.started) < now - 300000) {
        p.status = "확인 불가";
        p.error = "게시 처리 중 연결이 끊겼습니다.";
        changed = true;
        notify(s, "게시", p.error, "calendar");
      }
      if (p.status === "예약" && instant(p) < now - 3600000 && !p.error) {
        p.error = "예약 시각이 지났습니다. 계정과 게시 상태를 확인하세요.";
        changed = true;
        notify(s, "예약", p.error, "calendar", "late-" + p.id, String(instant(p)));
      }
    }
    const p = s.posts
      .filter(
        (p) =>
          !s.paused &&
          p.status === "예약" &&
          p.account &&
          instant(p) <= now &&
          (p.retryAt ?? 0) <= now &&
          (s.limits[providerOf(p.channel)] ?? 0) <= now,
      )
      .sort((a, b) => instant(a) - instant(b))[0];
    if (!p) {
      if (changed) await save(sql, id, s);
      return;
    }
    const [account] = await sql<
      Connection[]
    >`select * from private.connection where brand=${id} and provider=${providerOf(p.channel)} and remote=${p.account!} and problem is null`;
    const error = promotionIssue(p, now) || issues(p, s.banned)[0]?.message;
    if (!account || error) {
      p.status = "실패";
      p.error = error ?? "계정 재연결 필요";
      notify(s, "게시", p.error, "calendar");
      await save(sql, id, s);
      return;
    }
    p.attempts = (p.attempts ?? 0) + 1;
    p.status = "게시 중";
    p.started = new Date().toISOString();
    delete p.error;
    await save(sql, id, s);
    await activity(sql, id, null, "게시 시도", { id: p.id });
    return { p, account };
  });
}
async function deliver(id: string) {
  const job = await claim(id);
  if (!job) return false;
  const { account, p } = job;
  const result = await tokenFor(account).then(
    (token): ReturnType<typeof publish> => {
      const error = promotionIssue(p, Date.now());
      return error ? Promise.resolve({ status: "실패", error }) : publish(account, token, p);
    },
    (error: unknown): Awaited<ReturnType<typeof publish>> => ({
      status: "실패",
      error: error instanceof TemporaryTokenError ? "계정 연결을 갱신하는 데 시간이 걸리고 있습니다." : "계정을 다시 연결해 주세요.",
      retryable: error instanceof TemporaryTokenError,
    }),
  );
  await db().begin(async (sql) => {
    await sql`select 1 from public.brand where id=${id} for update`;
    const { s } = await studio(sql, id);
    const post = s.posts.find((q) => q.id === p.id);
    if (!post || post.status !== "게시 중" || post.started !== p.started) return;
    if (result.status === "예약" && result.container) {
      // 처리가 끝날 때까지 같은 컨테이너만 조회한다. 대기는 실패 횟수에 포함하지 않는다.
      post.status = "예약";
      post.container = result.container;
      post.containerAt ??= Date.now();
      post.attempts = 0;
      post.retryAt = Date.now() + 60000;
      post.error = "동영상을 준비하고 있습니다.";
      await save(sql, id, s);
      return;
    }
    post.status = result.status;
    post.error = result.error;
    if (result.remote) post.remote = result.remote;
    if (result.status === "게시됨") post.published = new Date().toISOString();
    if (result.status === "실패" && "retryable" in result && result.retryable && (post.attempts ?? 0) < 3) {
      post.status = "예약";
      post.retryAt = result.until ?? Date.now() + 60000 * 2 ** (post.attempts ?? 0);
      post.error = "게시하지 못했습니다. 다시 시도할 예정입니다.";
    }
    if (result.until) s.limits[account.provider] = result.until;
    notify(
      s,
      "게시",
      post.channel + " · " + (post.error ?? post.status) + " · " + post.text.slice(0, 40),
      post.published ? "past" : "calendar",
    );
    await activity(sql, id, null, post.status, { id: post.id, result });
    await save(sql, id, s);
  });
  return true;
}
async function syncAccount(a: Connection, s: Studio, now: number, hourly: boolean, failures: Connection[]) {
  const v = a.provider;
  let token: string;
  try {
    token = await tokenFor(a);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    a.problem = "다시 연결해 주세요.";
    failures.push(a);
    return;
  }
  if (v === "instagram" && s.rule?.remote === a.remote && !s.paused && process.env.WEBHOOK_VERIFY_TOKEN) {
    const rule = s.rule;
    // 네트워크 요청 전에 기록한다. 응답이 끊겨도 같은 댓글에는 다시 보내지 않는다.
    const queue = await db()`insert into private.private_reply(remote,event,outcome)
   select i.remote,i.event,'확인 불가' from private.inbox i join private.studio st on st.brand=i.brand
   where i.brand=${a.brand} and i.provider='instagram' and i.remote=${a.remote} and i.kind='댓글'
   and not i.resolved and i.category not in ('불만','스팸') and i.sender_id is not null
   and i.sender_id<>i.remote and trim(i.body)=${rule.keyword} and i.created>${rule.since}::text::timestamptz
   and i.created between now()-interval '6 days' and now() and st.state->'rule'->>'since'=${rule.since}
   and st.state->>'paused'='false' and not exists(select 1 from private.opt_out o where o.remote=i.remote and o.sender_id=i.sender_id)
   and not exists(select 1 from private.private_reply p where p.remote=i.remote and p.event=i.event)
   order by i.created limit 3 on conflict do nothing returning event`;
    for (const { event } of queue) {
      const outcome = await privateReply(a.remote, token, event, rule.message).catch(() => "확인 불가");
      await db()`update private.private_reply set outcome=${outcome} where remote=${a.remote} and event=${event}`;
      if (outcome === "확인 불가") notify(s, "계정", "비공개 답장이 실제로 보내졌는지 확인해 주세요.", "inbox");
    }
  }
  if (isGoogle(v)) {
    if (hourly && s.targets[v]) {
      const old = s.dashboard[v] ?? [];
      const rows = await google(v, token, s.targets[v]!);
      s.dashboard[v] = rows;
      if (v === "gsc") {
        const fresh = rows.find(
          (r) =>
            r.group?.startsWith("검색어") &&
            r.previous != null &&
            r.previous < r.value &&
            !old.some((o) => o.label === r.label && o.value >= r.value),
        );
        if (fresh)
          notify(
            s,
            "소재",
            fresh.label + " 검색 노출 " + fresh.previous + "회 → " + fresh.value + "회",
            "gsc",
            "query-" + fresh.label,
            dateOf(now),
          );
      } else {
        const dates = rows.filter((r) => r.group?.startsWith("날짜별"));
        const date = dateOf(now);
        const before = dates.find((r) => r.label === addDays(date, -1)),
          today = dates.find((r) => r.label === date);
        if (
          today &&
          before &&
          today.value > before.value &&
          s.posts.some((p) => p.published && dateOf(p.published) === date)
        )
          notify(s, "성과", "게시 전날 방문 " + before.value + "회 · 오늘 " + today.value + "회", "ga4", "ga4-" + date);
      }
    }
    return;
  }
  const checkpoints = [72, 24, 5, 3, 1];
  const due = s.posts
    .filter(
      (p) =>
        p.remote &&
        p.published &&
        p.account === a.remote &&
        providerOf(p.channel) === v &&
        (p.metricsRetryAt ?? 0) <= now &&
        ((!p.snapshot && checkpoints.some((h) => h > (p.checked ?? 0) && now - Date.parse(p.published!) >= h * 3600000)) ||
          (p.snapshot &&
            hourly &&
            now - Date.parse(p.published) < 30 * day &&
            (!p.latest || now - Date.parse(p.latest.at) >= day))),
    )
    .sort((a, b) => (a.latest?.at ?? "").localeCompare(b.latest?.at ?? ""));
  for (const p of due.slice(0, 10)) {
    const elapsed = (now - Date.parse(p.published!)) / 3600000;
    const checkpoint = checkpoints.find((h) => elapsed >= h && h > (p.checked ?? 0));
    if (!checkpoint && !p.snapshot) continue;
    let m;
    try {
      m = await metrics(a, token, p.remote!);
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 401 || error.status === 429 || [4, 17, 32, 190, 613].includes(error.code ?? 0))
      )
        throw error;
    }
    if (!m) {
      p.metricsRetryAt = now + 3600000;
      continue;
    }
    delete p.metricsRetryAt;
    p.latest = m;
    if (!checkpoint) continue;
    p.checked = checkpoint;
    notify(
      s,
      "성과",
      p.text.slice(0, 25) + " · " + Math.floor(elapsed) + "시간 후 답글·댓글 " + m.replies + "개",
      "stats",
      "metrics-" + p.id,
      String(checkpoint),
    );
    if (checkpoint === 72) {
      const previous = s.posts
        .filter((q) => q.channel === p.channel && q.kind === p.kind && q.snapshot && q.published! < p.published!)
        .sort((a, b) => b.published!.localeCompare(a.published!))[0];
      if (previous)
        notify(
          s,
          "성과",
          kindLabel(p.kind) + " · 이전 글 답글 " + previous.snapshot!.replies + "개, 이번 글 " + m.replies + "개",
          "stats",
        );
      p.snapshot = m;
      s.advice.unshift(note("system", "3일 성과 분석", observation(s)));
      notify(s, "조언", "게시 후 3일간의 성과를 집계했습니다. 다음 글을 검토해 주세요.", "advice");
    }
  }
  if (hourly) {
    if (v === "threads" && s.watch && process.env.THREADS_EXTRAS === "1") {
      const results = await searchThreads(token, s.watch);
      const fresh = results.filter((r) => r.text && !s.imported.includes("threads-" + r.id));
      for (const r of fresh) {
        s.imported.unshift("threads-" + r.id);
        s.notes.unshift(note("system", "스레드 레퍼런스", r.text!.slice(0, 1000), r.permalink ?? "@" + r.username));
      }
      if (fresh.length)
        notify(s, "소재", "검색어 ‘" + s.watch + "’ 관련 참고 글 " + fresh.length + "개를 찾았습니다.", "materials");
    }
    const rows = await social(a, token, (ages) => {
      (s.ages ??= {})[v] = ages;
    });
    s.dashboard[v] = rows;
    const followers = rows.find((r) => r.label === "팔로워");
    if (followers)
      s.audience[v] = [
        ...(s.audience[v] ?? []).filter((r) => r.label !== dateOf(now)),
        { label: dateOf(now), value: followers.value },
      ].slice(-90);
  }
}
async function plan(b: Brand, s: Studio, accounts: Connection[], now: number, ai?: AiRequest) {
  const today = dateOf(now);
  const month = today.slice(0, 7);
  const dayIndex = weekday(today);
  if (s.lastDay !== today) {
    const begin = Date.parse(month + "-01T00:00:00+09:00");
    if (today.endsWith("-01") || today.endsWith("-03")) {
      const previous = new Date(begin + day);
      previous.setUTCMonth(previous.getUTCMonth() - 1);
      const reportKind = addDays(month + "-01", -1).slice(0, 7) + " 월간 리포트";
      s.reports = s.reports.filter((n) => n.kind !== reportKind);
      s.reports.unshift(note("system", reportKind, report(s, +previous - day, begin)));
      if (today.endsWith("-01") && [1, 4, 7, 10].includes(Number(month.slice(5)))) {
        previous.setUTCMonth(previous.getUTCMonth() - 2);
        s.reports.unshift(note("system", "분기 리뷰", report(s, +previous - day, begin)));
      }
      notify(s, "성과", "지난달 리포트를 확인하세요.", "stats");
    }
    for (const c of channels) {
      const progress = streak(s, c, today);
      const planned = s.posts.filter(
        (p) => p.status === "예약" && p.channel === c && p.date >= today && p.date <= addDays(today, 6 - dayIndex),
      ).length;
      if (progress.done + planned < progress.goal && dayIndex >= 3)
        notify(
          s,
          "예약",
          c + " 이번 주 게시 목표까지 " + (progress.goal - progress.done - planned) + "개 남았습니다.",
          "drafts",
          "goal-" + c,
          addDays(today, -dayIndex),
        );
    }
    s.lastDay = today;
  }
  const monthly = !!s.strategies.length && today.endsWith("-15") && s.lastMonth !== month;
  const weekly = WEEKDAYS[dayIndex] === s.cadence.draftDay && s.lastWeek !== today;
  if (weekly || monthly) {
    const from = addDays(today, 32 - Number(today.slice(-2))).slice(0, 7) + "-01";
    let partial = "";
    const made = await generate(
      b,
      s,
      "system",
      {
        ...(monthly ? { from, days: new Date(Date.UTC(+from.slice(0, 4), +from.slice(5), 0)).getUTCDate() } : {}),
        onPartial: (reason) => { partial = reason; },
      },
      ai,
    );
    if (partial) {
      notify(s, "초안", made.length + "개를 초안으로 저장했습니다. " + partial, "drafts", "generation-" + today);
      return;
    }
    if (monthly) s.lastMonth = month;
    else {
      s.lastWeek = today;
      for (const p of made) {
        const provider = providerOf(p.channel);
        const account = accounts.find((a) => a.provider === provider && !a.problem);
        if (account && s.auto[provider] && !p.event && !issues(p, s.banned).length) {
          p.status = "예약";
          p.account = account.remote;
        }
      }
    }
  }
}
async function refresh(id: string) {
  const data = await db().begin(async (sql) => {
    const [b] = await sql<Brand[]>`select id,name,features,mood,link_url,(created_at at time zone 'Asia/Seoul')::date::text as "createdDate" from public.brand where id=${id}`;
    const accounts = await sql<Connection[]>`select * from private.connection where brand=${id}`;
    return { b, accounts, ai: await aiRequest(sql, id, null, "자동 초안"), ...(await studio(sql, id)) };
  });
  const { b, s, accounts, version } = data;
  if (!b) return;
  const now = Date.now(),
    hourly = !s.lastSync || Date.parse(s.lastSync) < now - 3600000;
  const before = JSON.stringify(s);
  const syncDay = dateOf(now);
  const failures: Connection[] = [];
  for (const a of accounts) {
    try {
      await syncAccount(a, s, now, hourly, failures);
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.code === 190)) {
        a.problem = "권한을 확인해 주세요.";
        failures.push(a);
        continue;
      }
      if (hourly) {
        const message =
          e instanceof TemporaryTokenError ? " 계정 연결 갱신이 지연됐습니다. 다시 시도합니다." : " 데이터를 가져오지 못했습니다. 연결 권한과 분석 대상을 확인해 주세요.";
        notify(s, "계정", a.provider + message, a.provider, "sync-" + a.provider, syncDay);
      }
    }
  }
  if (hourly) {
    for (const url of s.feeds) {
      try {
        const fresh = (await readFeed(url)).filter((t) => !s.imported.includes(url + "#" + t));
        for (const t of fresh) {
          s.imported.unshift(url + "#" + t);
          s.notes.unshift(note("system", "피드", t, url));
        }
        s.imported = s.imported.slice(0, 1000);
        if (fresh.length) notify(s, "소재", "새 참고 자료 " + fresh.length + "개를 가져왔습니다.", "materials");
      } catch {
        notify(s, "소재", "피드를 읽지 못했습니다. " + url, "materials", "feed-" + url, syncDay);
      }
    }
    s.lastSync = new Date(now).toISOString();
  }
  const complaints =
    await db()`select id from private.inbox where brand=${id} and category='불만' and not resolved and created>now()-interval '24 hours' limit 3`;
  if (complaints.length >= 3 && !s.notices.some((n) => n.id === "complaints-" + dateOf(now)))
    notify(s, "계정", "하루 동안 불만이 3건 이상 들어왔습니다. 예약을 확인해 주세요.", "inbox", "complaints-" + dateOf(now));
  try {
    if (!s.setup && !s.notices.some((n) => n.id === "generation-" + dateOf(now) && Date.parse(n.at) > now - 3600000))
      await plan(b, s, accounts, now, data.ai);
  } catch (error) {
    notify(s, "초안", error instanceof InputError ? error.message : "초안을 만들지 못했습니다. 생성 설정을 확인하세요.", "drafts", "generation-" + dateOf(now));
  }
  const changed = before !== JSON.stringify(s);
  if (!changed && !failures.length) return;
  await db().begin(async (sql) => {
    const [brand] = await sql`select 1 from public.brand where id=${id} for update`;
    if (!brand) return;
    const latest = await studio(sql, id);
    const target = latest.version === version ? s : latest.s;
    let dirty = changed && latest.version === version;
    // 연결 오류와 알림은 같은 트랜잭션에 저장한다. 도중에 다시 연결한 계정은 제외한다.
    for (const a of failures) {
      const [updated] = await sql`update private.connection set problem=${a.problem}
        where brand=${id} and provider=${a.provider} and secret=${a.secret} and problem is null returning provider`;
      if (updated) {
        notify(target, "계정", a.provider + " · " + a.problem, a.provider);
        dirty = true;
      }
    }
    if (dirty) await save(sql, id, target);
  });
}
async function sendMail(id: string) {
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) return;
  const sql = db();
  await sql`insert into private.mail(brand,event,email,body)
 select distinct s.brand,coalesce(n->>'mailEvent',n->>'id'),lower(p.email),n->>'topic' from private.studio s
 join private.access a on s.brand=a.brand join private.profile p on p.person=a.person
 cross join lateral jsonb_array_elements(s.state->'notices') n
 where s.brand=${id} and p.email<>'' and s.brand=any(p.projects) and n->>'topic'=any(p.topics) and (n->>'at')::timestamptz>now()-interval '23 hours'
 on conflict do nothing`;
  const jobs =
    await sql`select m.* from private.mail m where brand=${id} and sent is null and m.created>now()-interval '23 hours' and exists(
 select 1 from private.access a join private.profile p on p.person=a.person where a.brand=m.brand and m.brand=any(p.projects) and m.body=any(p.topics) and lower(p.email)=m.email) limit 10`;
  for (const m of jobs) {
    const key = createHash("sha256")
      .update(JSON.stringify([id, m.event, m.email]))
      .digest("hex");
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to: [m.email],
        subject: "모락 · " + m.body,
        text: m.body + "\n\n로그인해서 확인해 주세요.\n" + process.env.APP_URL + "/projects/" + id,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (r.ok) await sql`update private.mail set sent=now() where brand=${id} and event=${m.event} and email=${m.email}`;
  }
}
export async function runProject(brand: string) {
  for (let i = 0; i < 4; i++) if (!(await deliver(brand))) break;
  await refresh(brand);
  await sendMail(brand);
  await syncAds(brand);
}
export async function work() {
  const sql = db();
  const projects = await sql`update private.studio set next_run=now()+interval '5 minutes' where brand in
 (select brand from private.studio where next_run<=now() order by next_run limit 10 for update skip locked) returning brand`;
  let failed = 0;
  for (const { brand } of projects) {
    try {
      await runProject(brand);
    } catch {
      failed++;
    } finally {
      await sql`update private.studio set next_run=now()+interval '30 seconds' where brand=${brand}`;
    }
  }
  return { visited: projects.length, failed };
}
