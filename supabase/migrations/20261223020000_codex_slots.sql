-- 요청 시각으로 실행 중인 Codex 작업만 빠르게 찾는다.
create index ai_usage_codex_pending on private.ai_usage (at)
  where provider = 'codex' and status = 'pending';
