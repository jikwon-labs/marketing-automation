import { describe, expect, it } from "vitest";
import { checkPost, postLength } from "./post-check";

describe("postLength", () => {
  it("스레드는 이모지를 바이트로, 나머지는 글자로 센다", () => {
    expect(postLength("스레드", "가계부")).toBe(3);
    expect(postLength("스레드", "가\u{1F600}")).toBe(5);
    expect(postLength("인스타그램", "가\u{1F600}")).toBe(2);
  });
});

describe("checkPost", () => {
  const messages = (...args: Parameters<typeof checkPost>) => checkPost(...args).map((issue) => issue.message);

  it("한도 안의 글과 빈 글은 문제가 없다", () => {
    expect(checkPost("스레드", "가".repeat(500), false)).toEqual([]);
    expect(checkPost("인스타그램", "가".repeat(2200), true)).toEqual([]);
    expect(checkPost("인스타그램", " ", false)).toEqual([]);
  });

  it("글자 수를 넘으면 줄일 만큼 알려 준다", () => {
    expect(messages("스레드", "가".repeat(503), false)).toEqual(["글자 수가 3자 초과되었습니다."]);
  });

  it("스레드 링크는 서로 다른 것만 센다", () => {
    const links = (n: number) => Array.from({ length: n }, (_, i) => `https://example.com/${i}`).join(" ");
    expect(checkPost("스레드", `${links(5)} https://example.com/0`, false)).toEqual([]);
    expect(messages("스레드", links(6), false)[0]).toContain("현재 6개");
  });

  it("인스타는 사진, 해시태그, @ 태그를 본다", () => {
    expect(messages("인스타그램", "글", false)[0]).toContain("이미지가 필요");
    expect(messages("인스타그램", "#가 ".repeat(31), true)[0]).toContain("현재 31개");
    expect(messages("인스타그램", "@a ".repeat(21), true)[0]).toContain("현재 21개");
  });

  it("대가를 받은 글은 첫 줄 표시를 요구하고, 고친 글은 통과한다", () => {
    const [issue] = checkPost("스레드", "써 봤습니다.\n제품을 제공받았습니다.", false);
    expect(issue.fix?.text.startsWith("[광고] ")).toBe(true);
    expect(checkPost("스레드", issue.fix!.text, false)).toEqual([]);
  });
});
