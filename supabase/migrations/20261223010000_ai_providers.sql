-- 기존 키와 사용 기록은 Claude로 유지한다. Codex 실행 한도는 달러와 구분한다.
alter table private.ai_key
  add column provider text not null default 'claude' check (provider in ('claude','openai','codex')),
  add column monthly_runs integer check (monthly_runs between 0 and 100000),
  add constraint ai_limit_unit check (
    (provider = 'codex' and monthly_runs is not null and monthly_limit = 0)
    or (provider <> 'codex' and monthly_runs is null)
  );
alter table private.ai_usage
  add column provider text not null default 'claude' check (provider in ('claude','openai','codex'));
