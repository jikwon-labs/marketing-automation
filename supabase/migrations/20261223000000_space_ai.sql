-- 키를 교체하거나 삭제해도 이번 달 사용량을 유지한다.
create table private.ai_key (
  brand uuid primary key references public.brand on delete cascade,
  revision uuid not null default gen_random_uuid(),
  secret text not null,
  monthly_limit bigint not null check (monthly_limit between 0 and 10000000000)
);
create table private.ai_usage (
  id uuid primary key default gen_random_uuid(),
  brand uuid not null references public.brand on delete cascade,
  person uuid,
  operation text not null,
  model text not null,
  at timestamptz not null default clock_timestamp(),
  status text not null default 'pending' check (status in ('pending','settled','unknown','rejected')),
  micro_usd bigint not null check (micro_usd >= 0),
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0)
);
create index ai_usage_brand_at on private.ai_usage (brand, at);
alter table private.ai_key enable row level security;
alter table private.ai_usage enable row level security;
revoke all on private.ai_key, private.ai_usage from public, anon, authenticated;
