"""문서 검사: 이모지, 없는 파일 링크, 없는 결정 번호, 플레이북 형식.

  --hook       Codex와 Claude Code에서 실행한다. 문제가 있으면 종료 코드 2로 알린다.
  --all        저장소의 모든 마크다운을 검사한다.
  --next       모든 워크트리의 DECISIONS.md 를 보고 다음 결정 번호를 알려 준다.
  파일 경로들  그 파일만 검사한다.
"""
import json
import pathlib
import re
import subprocess
import sys

EMOJI = re.compile(
    "[\U0001F000-\U0001FAFF\u231A\u231B\u23E9-\u23F3\u2600-\u2604\u26A0\u26A1\u26D4"
    "\u2705\u2714\u2716\u2728\u274C\u274E\u2753-\u2757\u2763\u2764\u2795-\u2797\u2B50\u2B55\uFE0F]")
LINK = re.compile(r"\]\(([^)\s]+)\)")
CODE_PATH = re.compile(r"`([\w./-]+\.(?:md|tsv))(?::\d+)?`")
# "2차 9번", "2차 11번, 13번", "3차 14~19번"
REF = re.compile(r"(\d+)차 (\d+(?:번)?(?:\s*[,~]\s*\d+(?:번)?)*)")
ROUND_REF = re.compile(r"DECISIONS(?:\.md)?`?\s+(\d+)차")


def git(cwd, *args):
    out = subprocess.run(["git", "-c", "core.quotepath=off", *args], cwd=str(cwd),
                         capture_output=True, encoding="utf-8")
    return out.stdout if out.returncode == 0 else ""


def find_root(path):
    """이 저장소(DECISIONS.md 가 있는 곳)의 최상위 폴더. 다른 저장소면 None."""
    folder = path if path.is_dir() else path.parent
    if not folder.is_dir():
        return None
    top = git(folder, "rev-parse", "--show-toplevel").strip()
    root = pathlib.Path(top) if top else None
    return root if root and (root / "DECISIONS.md").is_file() else None


def decisions(text):
    """{차수: {결정 번호}}"""
    rounds, current = {}, None
    for line in text.splitlines():
        if line.startswith("## "):
            head = re.match(r"## (\d+)차", line)
            current = rounds.setdefault(int(head[1]), set()) if head else None
        elif current is not None:
            item = re.match(r"(\d+)\. ", line)
            if item:
                current.add(int(item[1]))
    return rounds


def added_lines(root, path):
    """새로 쓰거나 고친 줄 번호. 커밋된 적 없는 파일이면 None(전체)."""
    if not git(root, "ls-tree", "HEAD", "--", str(path.relative_to(root))).strip():
        return None
    result = set()
    for start, count in re.findall(r"(?m)^@@ -\S+ \+(\d+)(?:,(\d+))? @@",
                                   git(root, "diff", "-U0", "HEAD", "--", str(path))):
        result.update(range(int(start), int(start) + int(count or 1)))
    return result


def ref_numbers(text):
    numbers = []
    for part in text.split(","):
        ends = [int(n) for n in re.findall(r"\d+", part)]
        numbers += range(ends[0], ends[-1] + 1)
    return numbers


def check(root, path, rounds, names):
    name = path.relative_to(root)
    added = added_lines(root, path)
    problems, fenced = [], False
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        def report(message):
            problems.append(f"{name}:{number} {message}")

        if (added is None or number in added) and EMOJI.search(line):
            report(f"이모지: {EMOJI.search(line)[0]}")
        if line.lstrip().startswith("```"):
            fenced = not fenced
            continue
        # 스킬 문서의 경로와 번호는 예시라서 이모지만 본다.
        if name.parts[0] in (".agents", ".claude"):
            continue
        if not fenced:
            for target in LINK.findall(re.sub(r"`[^`]*`", "", line)):
                target = target.split("#")[0]
                if target and not re.match(r"[a-z][a-z+.-]*:", target) \
                        and not (path.parent / target).exists():
                    report(f"없는 파일 링크: {target}")
            for target in CODE_PATH.findall(line):
                # 폴더 없이 이름만 쓴 것은 저장소 어디든 그 파일이 있으면 된다.
                if not (root / target).exists() and not (path.parent / target).exists() \
                        and target not in names:
                    report(f"없는 문서 경로: {target}")
        for value in ROUND_REF.findall(line):
            if int(value) not in rounds:
                report(f"DECISIONS.md 에 {value}차가 없음")
        if path.name == "DECISIONS.md" or "DECISIONS" in line:
            for value, items in REF.findall(line):
                if "번" not in items:
                    continue
                missing = [n for n in ref_numbers(items) if n not in rounds.get(int(value), ())]
                if missing:
                    report(f"DECISIONS.md {value}차에 없는 번호: {', '.join(map(str, missing))}번")
    return problems


def check_playbook(root, path):
    """check.py 로 그 분야만 본다. 조사 중인 상태는 정상이므로 '조사 안 됨'은 뺀다."""
    script = root / "docs/research/playbook/check.py"
    if path.parent != script.parent or path.name == "README.md" or not script.is_file():
        return []
    out = subprocess.run([sys.executable, str(script), path.stem],
                         capture_output=True, encoding="utf-8")
    if out.returncode == 0:
        return []
    if "문제 " not in out.stdout:
        return [f"playbook/check.py 실행 실패: {out.stderr.strip()[-300:]}"]
    lines = re.split(r"(?m)^문제 \d+개\n", out.stdout)[-1].splitlines()
    return [f"플레이북: {line}" for line in lines if line and "조사 안 됨" not in line]


def run(root, paths):
    rounds = decisions((root / "DECISIONS.md").read_text(encoding="utf-8"))
    names = {p.name for p in listed(root, "--cached", "--others", "--exclude-standard")}
    problems = []
    for path in paths:
        if path.suffix == ".md" and path.is_file():
            problems += check(root, path, rounds, names) + check_playbook(root, path)
    return problems


def listed(root, *args):
    return [root / p for p in git(root, "ls-files", "-z", *args).split("\0") if p]


def next_number(root):
    rounds = {}
    for line in git(root, "worktree", "list", "--porcelain").splitlines():
        if line.startswith("worktree "):
            file = pathlib.Path(line[len("worktree "):]) / "DECISIONS.md"
            if file.is_file():
                found = decisions(file.read_text(encoding="utf-8"))
                print(f"{file}: {max(found, default=0)}차, "
                      f"{max((n for s in found.values() for n in s), default=0)}번까지")
                for key, items in found.items():
                    rounds.setdefault(key, set()).update(items)
    print(f"다음: {max(rounds, default=0) + 1}차, "
          f"{max((n for s in rounds.values() for n in s), default=0) + 1}번부터")


def hook():
    data = json.load(sys.stdin)
    # Codex의 패치 하나가 여러 파일을 바꿀 수 있어 종료 검사와 같은 대상을 본다.
    patch = data.get("tool_name") == "apply_patch"
    if patch and ".md" not in data.get("tool_input", {}).get("command", ""):
        return 0
    if data.get("hook_event_name") == "Stop" or patch:
        # 한 번 알린 뒤에는 막지 않는다. 계속 막으면 끝나지 않는다.
        if not patch and data.get("stop_hook_active"):
            return 0
        root = find_root(pathlib.Path(data["cwd"]).resolve())
        if not root:
            return 0
        changed = git(root, "diff", "--name-only", "-z", "HEAD").split("\0")
        paths = [root / p for p in changed if p] + listed(root, "--others", "--exclude-standard")
    else:
        file_path = data.get("tool_input", {}).get("file_path")
        if not file_path:
            return 0
        path = (pathlib.Path(data.get("cwd", ".")) / file_path).resolve()
        root = find_root(path) if path.suffix == ".md" else None
        if not root:
            return 0
        paths = [path]
    problems = run(root, paths)
    if not problems:
        return 0
    print("문서 검사에서 문제를 찾았다. 이번에 만든 문제면 고치고, "
          "원래 있던 문제나 다른 작업의 것이면 고치지 말고 사용자에게 알린다.", file=sys.stderr)
    print("\n".join(problems[:20]), file=sys.stderr)
    if len(problems) > 20:
        print(f"외 {len(problems) - 20}개", file=sys.stderr)
    return 2


def main():
    args = sys.argv[1:]
    if args == ["--hook"]:
        return hook()
    root = find_root(pathlib.Path.cwd().resolve())
    if not args or not root:
        print(__doc__)
        return 1
    if args == ["--next"]:
        next_number(root)
        return 0
    paths = (listed(root, "--cached", "--others", "--exclude-standard") if args == ["--all"]
             else [pathlib.Path(a).resolve() for a in args])
    problems = run(root, paths)
    print("\n".join(problems + [f"문제 {len(problems)}개"]))
    return int(bool(problems))


if __name__ == "__main__":
    sys.exit(main())
