export type Channel = "스레드" | "인스타그램";
export type PostIssue = { message: string; fix?: { label: string; text: string } };

/**
 * Meta 공식 문서에서 2026-12-22 에 확인한 한도.
 * 스레드: https://developers.facebook.com/docs/threads/overview , https://developers.facebook.com/docs/threads/posts
 * 인스타그램: https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media
 */
export const POST_LIMITS = {
  스레드: { length: 500, links: 5 },
  인스타그램: { length: 2200, hashtags: 30, mentions: 20 },
} as const;

const segmenter = new Intl.Segmenter("ko", { granularity: "grapheme" });
const encoder = new TextEncoder();

/** 스레드는 이모지를 UTF-8 바이트 수로 센다. */
export function postLength(channel: Channel, text: string) {
  if (channel === "인스타그램") return [...text].length;
  let length = 0;
  for (const { segment } of segmenter.segment(text)) {
    length += /\p{Extended_Pictographic}/u.test(segment) ? encoder.encode(segment).length : [...segment].length;
  }
  return length;
}

const count = (text: string, pattern: RegExp) => new Set(text.match(pattern)).size;

/** 올리기 전에 걸러야 할 문제. 비어 있으면 올려도 된다. */
export function checkPost(channel: Channel, text: string, hasImage: boolean): PostIssue[] {
  if (!text.trim()) return [];
  const issues: PostIssue[] = [];
  const over = postLength(channel, text) - POST_LIMITS[channel].length;
  if (over > 0) issues.push({ message: `글자 수가 ${over.toLocaleString()}자 초과됐습니다.` });

  if (channel === "스레드") {
    const links = count(text, /(?:https?:\/\/|www\.)[^\s]+/gi);
    if (links > POST_LIMITS.스레드.links) issues.push({ message: `링크는 최대 5개까지 넣을 수 있어요. (현재 ${links}개)` });
  } else {
    if (!hasImage) issues.push({ message: "인스타그램에 게시하려면 이미지가 필요합니다." });
    const hashtags = text.match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
    const mentions = text.match(/(?<![\w.])@[\w.]+/g)?.length ?? 0;
    if (hashtags > POST_LIMITS.인스타그램.hashtags) issues.push({ message: `해시태그는 최대 30개까지 넣을 수 있어요. (현재 ${hashtags}개)` });
    if (mentions > POST_LIMITS.인스타그램.mentions) issues.push({ message: `계정 태그는 최대 20개까지 넣을 수 있어요. (현재 ${mentions}개)` });
  }

  const firstLine = text.trimStart().split("\n")[0];
  if (/협찬|제공\s?받|원고료|체험단/.test(text) && !/광고|협찬/.test(firstLine)) {
    issues.push({
      message: "협찬이나 제품 제공을 받았다면 첫 줄에 광고임을 표시해 주세요.",
      fix: { label: "광고 표시 추가", text: `[광고] ${text.trimStart()}` },
    });
  }
  return issues;
}

// 두 채널과 로컬 저장소에 공통으로 맞춘 업로드 범위다.
export const maxImages = 20;
export const maxVideoBytes = 50_000_000;
export const fitsVideo = (bytes: number, seconds: number) =>
  bytes > 0 && bytes <= maxVideoBytes && seconds >= 3 && seconds <= 300;

export function checkMedia(media: {
  image: string;
  images?: { image: string; alt: string }[];
  video?: string;
  alt: string;
}): PostIssue[] {
  const { image, images, video, alt } = media;
  if (video && (image || images?.length)) return [{ message: "동영상과 이미지는 따로 게시해 주세요." }];
  if (images && images.length > maxImages) return [{ message: "이미지는 20장까지 올릴 수 있습니다." }];
  if (images?.length && (images[0].image !== image || images[0].alt !== alt))
    return [{ message: "첫 이미지와 대체 텍스트를 다시 확인해 주세요." }];
  return [];
}
