-- 작업 공간과 프로젝트 스페이스(DECISIONS 1차 2번, 3차 15번).
-- 화면의 "프로젝트"가 데이터에서는 brand 다.

create schema if not exists private;

create table public.workspace (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table public.workspace_member (
  workspace_id uuid not null references public.workspace (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);
create index workspace_member_user_id_idx on public.workspace_member (user_id);

create table public.brand (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspace (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  features text not null check (char_length(btrim(features)) between 1 and 2000),
  mood text not null check (char_length(btrim(mood)) between 1 and 500),
  link_url text check (link_url ~ '^https?://' and char_length(link_url) <= 2048),
  created_at timestamptz not null default now()
);
create index brand_workspace_id_created_at_idx on public.brand (workspace_id, created_at desc);

-- 가입하면 작업 공간을 하나 만들어 준다.
create function private.create_workspace_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_workspace_id uuid;
begin
  insert into public.workspace default values returning id into new_workspace_id;
  insert into public.workspace_member (workspace_id, user_id) values (new_workspace_id, new.id);
  return new;
end;
$$;

create trigger create_workspace_after_signup
after insert on auth.users
for each row execute function private.create_workspace_for_new_user();

alter table public.workspace enable row level security;
alter table public.workspace_member enable row level security;
alter table public.brand enable row level security;

-- 필요한 권한만 연다. 작업 공간과 구성원은 읽기만 되고, 프로젝트는 읽기와 추가만 된다.
revoke all on public.workspace, public.workspace_member, public.brand from anon, authenticated;
grant select on public.workspace, public.workspace_member to authenticated;
grant select on public.brand to authenticated;
grant insert (workspace_id, name, features, mood, link_url) on public.brand to authenticated;

create policy "내 구성원 기록만 읽는다" on public.workspace_member
for select to authenticated
using (user_id = (select auth.uid()));

create policy "내 작업 공간만 읽는다" on public.workspace
for select to authenticated
using (id in (select workspace_id from public.workspace_member where user_id = (select auth.uid())));

create policy "내 작업 공간의 프로젝트만 읽는다" on public.brand
for select to authenticated
using (workspace_id in (select workspace_id from public.workspace_member where user_id = (select auth.uid())));

create policy "내 작업 공간에만 프로젝트를 추가한다" on public.brand
for insert to authenticated
with check (workspace_id in (select workspace_id from public.workspace_member where user_id = (select auth.uid())));
