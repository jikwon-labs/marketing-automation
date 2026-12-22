begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

select is((select count(*)::int from public.workspace_member
  where user_id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b')),
  2, '가입하면 작업 공간이 하나씩 생긴다');

create temp table ws as
  select user_id, workspace_id from public.workspace_member
  where user_id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b');
grant select on ws to authenticated, anon;

insert into public.brand (workspace_id, name, features, mood)
  select workspace_id, 'B 프로젝트', '특징', '느낌' from ws where user_id = '00000000-0000-0000-0000-00000000000b';

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select lives_ok($$ insert into public.brand (workspace_id, name, features, mood, link_url)
  select workspace_id, 'A 프로젝트', '특징', '느낌', 'https://example.com' from ws
  where user_id = '00000000-0000-0000-0000-00000000000a' $$, '내 작업 공간에는 추가된다');
select results_eq('select name from public.brand', array['A 프로젝트'], '내 프로젝트만 보인다');
select is((select count(*)::int from public.workspace), 1, '내 작업 공간만 보인다');
select is((select count(*)::int from public.workspace_member), 1, '내 구성원 기록만 보인다');
select throws_ok($$ insert into public.brand (workspace_id, name, features, mood)
  select workspace_id, '침입', '특징', '느낌' from ws where user_id = '00000000-0000-0000-0000-00000000000b' $$,
  '42501', null, '남의 작업 공간에는 추가할 수 없다');
select throws_ok($$ insert into public.workspace_member (workspace_id, user_id)
  select workspace_id, '00000000-0000-0000-0000-00000000000a' from ws where user_id = '00000000-0000-0000-0000-00000000000b' $$,
  '42501', null, '남의 작업 공간에 스스로 들어갈 수 없다');
select throws_ok($$ update public.brand set name = '바꿈' $$, '42501', null, '수정 권한은 아직 없다');
select throws_ok($$ delete from public.brand $$, '42501', null, '삭제 권한은 아직 없다');
select throws_ok($$ insert into public.brand (workspace_id, name, features, mood)
  select workspace_id, '   ', '특징', '느낌' from ws where user_id = '00000000-0000-0000-0000-00000000000a' $$,
  '23514', null, '빈 이름은 저장되지 않는다');
select throws_ok($$ insert into public.brand (workspace_id, name, features, mood, link_url)
  select workspace_id, '이름', '특징', '느낌', 'javascript:alert(1)' from ws where user_id = '00000000-0000-0000-0000-00000000000a' $$,
  '23514', null, 'http 가 아닌 링크는 저장되지 않는다');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select * from public.brand', '42501', null, '로그인하지 않으면 읽을 수 없다');
select throws_ok('select * from public.workspace_member', '42501', null, '로그인하지 않으면 구성원도 읽을 수 없다');

select * from finish();
rollback;
