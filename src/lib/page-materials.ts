import { Parser } from "htmlparser2";
import { readPublicText } from "./feeds";

const skip = new Set(["head", "script", "style", "template", "noscript", "nav", "footer", "form", "svg", "iframe"]);
const block = new Set(["h1", "h2", "h3", "h4", "p", "li", "br", "div", "section", "article", "main", "blockquote"]);

// 문서에서 글자만 뽑는다. 페이지를 실행하거나 링크, 이미지, 스크립트를 추가로 요청하지 않는다.
export function pageCandidates(html: string) {
  const candidates = new Set<string>();
  let line = "", hidden = 0;
  function flush() {
    const text = line.replace(/\s+/g, " ").trim();
    if (text.length >= 8 && candidates.size < 20) candidates.add(text.slice(0, 500));
    line = "";
  }
  const parser = new Parser({
    onopentag(tag, attrs) {
      if (hidden || skip.has(tag) || "hidden" in attrs || attrs["aria-hidden"] === "true") hidden++;
      else if (block.has(tag)) flush();
    },
    ontext(text) {
      if (!hidden && line.length < 2000) line += text;
    },
    onclosetag(tag) {
      if (hidden) hidden--;
      else if (block.has(tag)) flush();
    },
  });
  parser.end(html);
  flush();
  return [...candidates];
}

export async function readMaterials(url: string) {
  return pageCandidates(await readPublicText(url, true));
}
