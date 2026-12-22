alter table private.mail add column created timestamptz not null default now();
create table private.inbox (
  id uuid primary key default gen_random_uuid(),
  brand uuid not null references public.brand on delete cascade,
  provider text not null, event text not null, kind text not null,
  sender text not null, body text not null, category text not null, reply text not null,
  created timestamptz not null default now(), resolved boolean not null default false,
  unique(brand,provider,event)
);
create index inbox_recent on private.inbox(brand,created desc);
create table private.preview (
  id uuid primary key default gen_random_uuid(),
  brand uuid not null references public.brand on delete cascade,
  post uuid not null, body text not null,
  expires timestamptz not null default now()+interval '7 days',
  unique(brand,post)
);
create table private.feedback (
  id uuid primary key default gen_random_uuid(),
  preview uuid not null references private.preview on delete cascade,
  sentence int not null, body text not null, created timestamptz not null default now()
);
create index feedback_by_preview on private.feedback(preview);
create table private.conversion (
  link uuid references private.tracking on delete cascade,
  event uuid, kind text not null check(kind in ('visit','sign_up','purchase')),
  created timestamptz not null default now(),primary key(link,event)
);
create table private.hit (
  link uuid not null references private.tracking on delete cascade,
  created timestamptz not null default now(),preview boolean not null
);
create index hits_by_link on private.hit(link,created);
alter table private.studio add constraint state_object check(jsonb_typeof(state)='object');
alter table private.inbox enable row level security;
alter table private.preview enable row level security;
alter table private.feedback enable row level security;
alter table private.conversion enable row level security;
alter table private.hit enable row level security;
revoke all on private.inbox,private.preview,private.feedback,private.conversion,private.hit from public,anon,authenticated;
