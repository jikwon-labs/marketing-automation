# 모락(Morak)

모락은 인스타그램·스레드 마케팅을 자동화하는 웹 서비스다. 영문 이름은 Morak, GitHub 저장소는 `jikwon-labs/morak` 이다(DECISIONS 7차 61번). Next.js + Supabase 로 만든다(DECISIONS 4차). 실행 방법과 문서 지도는 `README.md` 에 있다. Next.js 코드를 쓰기 전에 `AGENTS.md` 를 본다.

## 규칙

- 문서는 한국어 쉬운 말로 쓴다. 문서·주석·커밋 메시지에 이모지를 쓰지 않는다.
- 설계 판단은 `DECISIONS.md` 에 번호를 붙여 덧붙인다. 이미 적힌 결정을 바꿀 때도 지우지 않고 새 번호로 "N차를 바꾼다"고 적는다.
- 사실을 적을 때는 출처를 단다. 조사 근거는 `docs/research/` 에 있고, 약한 근거 표시((벤더 글), (벤더 설문), (검색 요약))를 그대로 따른다.
- Meta API 한도나 기능을 코드나 문서에 쓰기 전에 공식 문서로 다시 확인한다. `docs/tech/meta-api.md` 의 "다시 확인할 것" 목록이 그 대상이다.
- 커밋 메시지: `feat:` `fix:` `perf:` `chore:` `docs:` 머리말 뒤에 한국어 쉬운 말.
- 커밋·push 는 사용자가 요청했을 때만 한다.

## 작업 위치

- 파일을 고치는 작업은 `.claude/worktrees/<이름>` 워크트리에서 한다. 메인 폴더에서는 읽기만 한다.
- 만들기: `git fetch origin && git worktree add --no-track -b <브랜치> .claude/worktrees/<이름> origin/main`. 아직 머지되지 않은 브랜치에 이어지는 작업이면 그 브랜치를 기준으로 판다.
- PR 을 만들지 않는다. 사용자가 커밋을 요청하면 워크트리에서 커밋하고 바로 `main` 에 올린다: `git fetch origin && git rebase origin/main && git push origin HEAD:main`. 거절되면 강제로 밀지 말고 다시 fetch, rebase 한다. 충돌이 나면 사용자에게 알린다.
- 메인 폴더나 다른 워크트리의 커밋 안 된 변경은 옮기거나 지우지 않는다. 필요하면 사용자에게 묻는다.

## 하네스

- 문서를 고치면 `.claude/hooks/check_docs.py` 가 이모지, 없는 파일 링크, 없는 결정 번호, 플레이북 형식을 검사한다. 직접 돌릴 때는 `python3 .claude/hooks/check_docs.py --all`.
- 결정을 적을 때는 `/decide`, Meta API 사실을 확인할 때는 `/meta-check` 를 쓴다.

## 제품 원칙 (요약, 자세한 건 docs/product/overview.md)

- 게시 기본값은 수동 승인이다. 자동 발행은 계정별로 사람이 켠다.
- 팔로워·좋아요 증량, 먼저 보내는 DM 영업, 인스타 글의 스레드 단순 복사는 만들지 않는다.
- 성과는 내 계정의 과거와 비교하는 것을 기본으로 하고, 참여율 계산식은 항상 화면에 밝힌다.
