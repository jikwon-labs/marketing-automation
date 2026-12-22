#!/bin/sh
set -eu
umask 077
# 첫 줄만 인증에 쓰고 본문은 표준 입력으로 전달한다.
IFS= read -r CODEX_ACCESS_TOKEN
test -n "$CODEX_ACCESS_TOKEN"
export CODEX_ACCESS_TOKEN
mkdir -p "$CODEX_HOME"
exec timeout -k 3s 50s codex exec --json --ephemeral --ignore-user-config \
  --no-subagents --skip-git-repo-check --sandbox read-only \
  --disable shell_tool --disable unified_exec --disable apps --disable plugins \
  -c 'web_search="disabled"' -c 'approval_policy="never"' -c 'shell_environment_policy.inherit="none"' -
