import { describe, expect, it } from "vitest";
import { findLink, parseProject } from "./project-input";

function form(over: Record<string, string> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ name: "이름", features: "설명", ...over })) data.set(key, value);
  return data;
}

describe("parseProject", () => {
  it("이름과 설명만 있으면 된다", () => {
    expect(parseProject(form({ name: "  이름 " }))).toMatchObject({
      ok: true,
      data: { name: "이름", features: "설명", mood: null, link: null },
    });
  });

  it("고른 느낌은 저장하고 목록에 없는 값은 버린다", () => {
    expect(parseProject(form({ mood: "담백하게" }))).toMatchObject({ data: { mood: "담백하게" } });
    expect(parseProject(form({ mood: "아무 값" }))).toMatchObject({ ok: true, data: { mood: null } });
  });

  it("빈칸이면 칸마다 이유를 주고 적은 값은 돌려준다", () => {
    expect(parseProject(form({ name: " ", features: "", mood: "담백하게" }))).toMatchObject({
      ok: false,
      values: { mood: "담백하게" },
      errors: { name: "프로젝트 이름을 입력해 주세요.", features: "서비스 설명을 입력해 주세요." },
    });
    expect(parseProject(new FormData()).ok).toBe(false);
  });

  it("줄바꿈은 한 글자로 센다", () => {
    expect(parseProject(form({ features: "가\r\n".repeat(999) + "가나" })).ok).toBe(true);
    expect(parseProject(form({ features: "가".repeat(2001) })).ok).toBe(false);
  });
});

describe("findLink", () => {
  it.each([
    ["example.com 혼자 쓰는 가계부", "https://example.com/"],
    ["주소는 https://a.example.com/x?b=1 입니다", "https://a.example.com/x?b=1"],
    ["example.com에서 씁니다", "https://example.com/"],
    ["여기(http://example.com).", "http://example.com/"],
  ])("%s 에서 주소를 찾는다", (text, link) => {
    expect(findLink(text)).toBe(link);
  });

  it.each(["주소 없음", "문의는 me@example.com", "javascript:alert(1)", "버전 1.2.3 입니다"])(
    "%s 에서는 찾지 않는다",
    (text) => {
      expect(findLink(text)).toBeNull();
    },
  );
});
