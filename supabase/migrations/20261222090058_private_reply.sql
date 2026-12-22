-- 계정을 다시 연결하거나 두 프로젝트에서 써도 같은 댓글에는 한 번만 보낸다.
alter table private.inbox add column remote text, add column sender_id text;
create table private.opt_out (
  remote text, sender_id text, created timestamptz not null default now(),
  primary key(remote,sender_id)
);
create table private.private_reply (
  remote text, event text, outcome text not null,
  created timestamptz not null default now(),
  primary key(remote,event)
);
alter table private.opt_out enable row level security;
alter table private.private_reply enable row level security;
revoke all on private.opt_out, private.private_reply from public,anon,authenticated;
