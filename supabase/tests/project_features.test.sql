begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

create temporary table protected_tables as
select c.oid, c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='private' and relname in ('video','reply_attempt','ad_account','ad_action','revenue_key','revenue','ai_key','ai_usage');
select is((select count(*) from protected_tables where relrowsecurity),8::bigint,'기능별 테이블에 모두 행 보안 적용');
select is((select count(*) from protected_tables cross join (values ('anon'),('authenticated')) as roles(r)
  where has_table_privilege(r,oid,'select,insert,update,delete,truncate,references,trigger')),0::bigint,
  '브라우저에서 비공개 데이터에 직접 접근할 수 없다');

insert into public.workspace(id) values ('00000000-0000-4000-8000-000000000001');
insert into public.brand(id,workspace_id,name,features) values
 ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001','프로젝트 가','시험'),
 ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001','프로젝트 나','시험');
insert into private.tracking(id,brand,destination,label) values
 ('00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002','https://example.com/','시험');

select throws_ok($$insert into private.revenue(brand,link,event,kind,amount,currency) values
 ('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000004',gen_random_uuid(),'purchase',500,'KRW')$$,
 '23503',null,'다른 프로젝트 링크로 보낸 결제는 저장할 수 없다');
insert into private.revenue(brand,link,event,kind,amount,currency) values
 ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000004',gen_random_uuid(),'purchase',500,'KRW');
select throws_ok($$insert into private.revenue select * from private.revenue where brand='00000000-0000-4000-8000-000000000002'$$,
 '23505',null,'같은 결제는 한 번만 저장한다');
insert into private.reply_attempt(provider,remote,event,operation,brand)
 values ('instagram','test-remote','test-event','send','00000000-0000-4000-8000-000000000002');
select throws_ok($$insert into private.reply_attempt(provider,remote,event,operation,brand)
 values ('instagram','test-remote','test-event','send','00000000-0000-4000-8000-000000000003')$$,
 '23505',null,'같은 계정의 답장은 프로젝트가 달라도 중복 발송할 수 없다');
select * from finish();
rollback;
