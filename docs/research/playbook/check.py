"""기법 모음 검사: 목록 누락, 빠진 칸, 허용되지 않는 값, 출처 없음을 찾는다."""
import collections
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).parent
FIELDS = ["한 줄", "배경", "방법", "결과", "맞을 때", "안 맞을 때", "스레드 적용",
          "인스타 적용", "볼 지표", "근거 등급", "판정", "출처"]
GRADES = {"강함", "보통", "약함"}
VERDICTS = {"확인", "부분 확인", "확인 못 함"}

targets = {}
for line in (HERE / "targets.tsv").read_text(encoding="utf-8").splitlines()[1:]:
    tid, area, name, kind = line.split("\t")
    targets[tid] = (area, name, kind)

only = sys.argv[1] if len(sys.argv) > 1 else None
errors, seen = [], {}
for path in sorted(HERE.glob("*.md")):
    if path.name == "README.md" or (only and path.stem != only):
        continue
    for block in re.split(r"(?m)^## (?=[A-Z]\d{2} )", path.read_text(encoding="utf-8"))[1:]:
        tid = block[:3]
        if tid in seen:
            errors.append(f"{tid} 중복")
        got = re.findall(r"(?m)^- ([^:\n]+): *(.*)$", block)
        names = [k for k, _ in got]
        values = dict(got)
        if names != FIELDS:
            errors.append(f"{path.name} {tid} 칸이 다름: {names}")
        for key in FIELDS:
            if not values.get(key, "").strip():
                errors.append(f"{path.name} {tid} 빈칸: {key}")
        if values.get("근거 등급") not in GRADES:
            errors.append(f"{path.name} {tid} 근거 등급 값: {values.get('근거 등급')}")
        if values.get("판정") not in VERDICTS:
            errors.append(f"{path.name} {tid} 판정 값: {values.get('판정')}")
        if values.get("판정") != "확인 못 함" and "](http" not in values.get("출처", ""):
            errors.append(f"{path.name} {tid} 출처 주소 없음")
        seen[tid] = (path.stem, values.get("근거 등급"), values.get("판정"))

scope = {t for t, v in targets.items() if not only or v[0] == only}
errors += [f"{t} 조사 안 됨: {targets[t][1]}" for t in sorted(scope - seen.keys())]
if not only:
    errors += [f"{t} 가 targets.tsv 에 없음" for t in sorted(seen.keys() - scope)]

print(f"대상 {len(scope)}개 / 기록 {len(seen)}개")
print("판정:", dict(collections.Counter(v[2] for v in seen.values())))
print("근거 등급:", dict(collections.Counter(v[1] for v in seen.values())))
print(f"문제 {len(errors)}개")
print("\n".join(errors))
sys.exit(bool(errors))
