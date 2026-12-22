-- 운영 DB에서 pg_cron, pg_net, Vault를 켜고 Vault에 아래 두 이름을 저장한 후 한 번 실행한다.
-- marketing_origin은 https://로 시작하고 마지막에 /가 없는 앱 주소다.
-- marketing_worker_secret은 앱의 CRON_SECRET과 같은 값이다.
select cron.schedule(
  'marketing-worker', '* * * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='marketing_origin') || '/api/worker',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='marketing_worker_secret')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 290000
    );
  $job$
);
