create table private.video (
  id uuid primary key default gen_random_uuid(),
  brand uuid not null references public.brand on delete cascade,
  path text unique not null,
  bytes bigint not null check(bytes > 0),
  duration double precision check(duration > 0),
  ready boolean not null default false,
  check(not ready or duration is not null),
  created timestamptz not null default now()
);
create index video_brand on private.video(brand);
alter table private.preview add column media jsonb;

-- 전송 전부터 결과를 모르는 상태로 기록한다. 같은 계정의 같은 이벤트는 프로젝트를 넘어 한 번만 처리한다.
create table private.reply_attempt (
  provider text, remote text, event text, operation text,
  brand uuid not null references public.brand on delete cascade,
  outcome text not null default '확인 불가' check(outcome in ('성공','실패','확인 불가')),
  created timestamptz not null default now(),
  primary key(provider,remote,event,operation)
);
create table private.ad_account (
  brand uuid primary key references public.brand on delete cascade,
  remote text not null, secret text not null, expires timestamptz not null,
  currency text not null, name text not null,
  rules jsonb not null default '{}', campaigns jsonb not null default '[]',
  synced timestamptz, problem text
);
create table private.ad_action (
  brand uuid references public.brand on delete cascade,
  remote text, operation text, target text,
  reason text not null, created timestamptz not null default now(),
  outcome text not null default '확인 불가', result text,
  primary key(brand,remote,operation,target)
);
create table private.revenue_key (
  brand uuid primary key references public.brand on delete cascade,
  secret text not null, created timestamptz not null default now()
);
alter table private.tracking add constraint tracking_brand_link unique(brand,id);
create table private.revenue (
  brand uuid not null, link uuid not null, event uuid not null,
  kind text not null check(kind in ('purchase','refund')),
  amount bigint not null check(amount>0),
  currency text not null check(currency ~ '^[A-Z]{3}$'),
  created timestamptz not null default now(),
  primary key(brand,event),
  foreign key (brand,link) references private.tracking(brand,id) on delete cascade
);
create index revenue_link on private.revenue(brand,link,currency);
do $$
declare t text;
begin
  foreach t in array array['video','reply_attempt','ad_account','ad_action','revenue_key','revenue']
  loop
    execute format('alter table private.%I enable row level security', t);
    execute format('revoke all on private.%I from public,anon,authenticated', t);
  end loop;
end $$;

-- 기존 버킷의 공개 여부나 제한은 임의로 바꾸지 않는다.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('morak-videos','morak-videos',false,50000000,array['video/mp4'])
on conflict(id) do nothing;
