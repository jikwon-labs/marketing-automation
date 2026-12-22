-- 한 작업 공간에 여러 브랜드가 있어도 초대는 브랜드 한 곳에만 적용된다.
create table private.team (
  brand uuid references public.brand on delete cascade,
  person uuid references auth.users on delete cascade,
  primary key (brand, person)
);
create index team_person on private.team(person);
create table private.invite (
  token uuid primary key default gen_random_uuid(),
  brand uuid not null references public.brand on delete cascade,
  email text not null,
  expires timestamptz not null default now() + interval '7 days',
  unique(brand, email)
);
create table private.profile (
  person uuid primary key references auth.users on delete cascade,
  name text not null default '', display text not null default '',
  email text not null default '', projects uuid[] not null default '{}', topics text[] not null default '{}'
);
create table private.studio (
  brand uuid primary key references public.brand on delete cascade,
  state jsonb not null default '{}', version int not null default 0,
  next_run timestamptz not null default now()
);
create index studio_due on private.studio(next_run);
create table private.personal (
  brand uuid references public.brand on delete cascade,
  person uuid references auth.users on delete cascade,
  draft jsonb, seen timestamptz, primary key (brand,person)
);
create table private.activity (
  id bigint generated always as identity primary key,
  brand uuid not null references public.brand on delete cascade,
  person uuid references auth.users on delete set null,
  at timestamptz not null default now(), action text not null, detail jsonb
);
create index activity_by_brand on private.activity(brand,id desc);
create table private.connection (
  brand uuid references public.brand on delete cascade,
  provider text check (provider in ('threads','instagram','ga4','gsc')),
  handle text not null, remote text not null,
  secret text not null, expires timestamptz not null, scopes text not null,
  problem text, primary key (brand,provider)
);
create table private.asset (
  id uuid primary key default gen_random_uuid(),
  brand uuid not null references public.brand on delete cascade,
  mime text not null, body bytea not null, created timestamptz not null default now()
);
create index asset_brand on private.asset(brand);
create table private.tracking (
  id uuid primary key, brand uuid not null references public.brand on delete cascade,
  destination text not null, label text not null, listed boolean not null default false,
  clicks integer not null default 0, previews integer not null default 0, created timestamptz default now()
);
create index tracking_brand on private.tracking(brand);
create table private.mail (
  brand uuid references public.brand on delete cascade,
  event text, email text, body text not null, sent timestamptz,
  primary key (brand,event,email)
);
-- 응용 서버에서만 접근한다. Data API와 브라우저에는 권한을 주지 않는다.
do $$
declare t text;
begin
  foreach t in array array['team','invite','profile','studio','personal','activity','connection','asset','tracking','mail']
  loop
    execute format('alter table private.%I enable row level security', t);
    execute format('revoke all on private.%I from public,anon,authenticated', t);
  end loop;
end $$;
create view private.access as
  select b.id brand, m.user_id person, true as owner from public.brand b
  join public.workspace_member m on m.workspace_id=b.workspace_id
  union all select brand, person, false from private.team;
revoke all on private.access from public,anon,authenticated;
