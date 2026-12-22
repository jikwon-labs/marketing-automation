/** 대소문자와 앞뒤 빈칸만 다른 주소는 같은 주소로 본다. */
export const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** 여러 사람이 같은 주소를 등록했어도 한 통만 보내도록 받을 주소를 추린다. 먼저 등록한 표기를 쓴다. */
export function uniqueRecipients(emails: string[]) {
  return emails
    .map((email) => email.trim())
    .filter((email, index, all) => email && all.findIndex((other) => sameEmail(other, email)) === index);
}
