import { expect, test } from "vitest";
import { uniqueRecipients } from "./mail-recipients";

test("같은 주소는 대소문자나 빈칸이 달라도 한 번만 남긴다", () => {
  expect(uniqueRecipients(["me@example.com", "team@example.com", " Me@Example.com ", "team@example.com"])).toEqual(["me@example.com", "team@example.com"]);
});

test("빈 주소는 뺀다", () => {
  expect(uniqueRecipients(["", " ", "me@example.com"])).toEqual(["me@example.com"]);
});
