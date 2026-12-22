import { lookup } from "node:dns/promises";
import { get } from "node:https";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";
import { XMLParser } from "fast-xml-parser";

export function titles(xml: string): string[] {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error();
  const doc = new XMLParser({ processEntities: false, parseTagValue: false, ignoreAttributes: true }).parse(xml);
  const items = doc.rss?.channel?.item ?? doc.feed?.entry ?? [];
  return [items]
    .flat()
    .map((item) => item?.title)
    .filter((t) => typeof t === "string" && t.trim())
    .map((t) => t.slice(0, 240))
    .slice(0, 10);
}
export async function readPublicText(input: string, html = false) {
  const url = new URL(input);
  if (url.protocol !== "https:" || url.username || url.password || url.port || isIP(url.hostname) || url.hostname.startsWith("["))
    throw Error();
  const { address } = await lookup(url.hostname, { family: 4 });
  if (ipaddr.parse(address).range() !== "unicast") throw Error();
  // 검사한 주소에 직접 연결한다. 리디렉션을 따라가지 않는다.
  return new Promise<string>((resolve, reject) => {
    const request = get(
      url,
      {
        agent: false,
        family: 4,
        lookup: (_, options, cb) => cb(null, options.all ? [{ address, family: 4 }] : address, 4),
        signal: AbortSignal.timeout(7000),
      },
      (res) => {
        if (res.statusCode !== 200 || (html && !/^text\/html(?:;|$)/i.test(res.headers["content-type"] ?? ""))) {
          res.destroy();
          reject(Error());
          return;
        }
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
          if (body.length > 1000000) {
            reject(Error());
            request.destroy();
          }
        });
        res.on("end", () => resolve(body));
        res.on("error", reject);
      },
    );
    request.on("error", reject);
  });
}
export async function readFeed(input: string) {
  return titles(await readPublicText(input));
}
