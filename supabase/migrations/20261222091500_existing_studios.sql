-- 자동 작업을 도입하기 전에 만든 프로젝트에도 기본 작업 일정을 등록한다.
insert into private.studio (brand)
select id from public.brand
on conflict (brand) do nothing;
