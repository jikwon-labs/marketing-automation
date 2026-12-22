begin;
create extension if not exists pgtap with schema extensions;
select plan(6);
insert into auth.users(id,email) values
 ('11111111-1111-4111-8111-111111111111','owner@example.com'),
 ('22222222-2222-4222-8222-222222222222','member@example.com');
insert into public.brand(id,workspace_id,name,features)
select v.id::uuid,w.workspace_id,'시험','설명' from public.workspace_member w
cross join (values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')) v(id)
where user_id='11111111-1111-4111-8111-111111111111';
insert into private.team values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','22222222-2222-4222-8222-222222222222');
select is((select count(*) from private.access where person='22222222-2222-4222-8222-222222222222'),1::bigint,'팀원은 초대한 브랜드 한 곳에만 들어간다');
select is((select count(*) from private.access where person='22222222-2222-4222-8222-222222222222' and owner),0::bigint,'팀원은 소유자가 아니다');
select is((select count(*) from private.access where person='11111111-1111-4111-8111-111111111111' and owner),2::bigint,'소유자는 자신의 브랜드를 관리한다');
select ok(not has_table_privilege('authenticated','private.connection','select'),'연결 비밀값을 API에 공개하지 않는다');
select ok(not has_table_privilege('anon','private.studio','select'),'로그인하지 않은 사용자는 데이터를 볼 수 없다');
delete from public.brand where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select is((select count(*) from private.access where person='22222222-2222-4222-8222-222222222222'),0::bigint,'프로젝트 삭제와 동시에 접근 권한도 사라진다');
select * from finish();
rollback;
