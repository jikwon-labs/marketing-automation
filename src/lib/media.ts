import "server-only";
import { createHmac } from "node:crypto";
export function signature(id: string, expires: number) {
  return createHmac("sha256", process.env.CRON_SECRET!)
    .update(id + "." + expires)
    .digest("hex");
}
export function publicMedia(path: string) {
  const expires = Date.now() + 3600000;
  return process.env.APP_URL + path + "?expires=" + expires + "&signature=" + signature(path.slice(7), expires);
}
