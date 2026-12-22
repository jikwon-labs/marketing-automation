import { AtSign } from "lucide-react";
import type { Channel } from "@/lib/post-check";

/** 채널을 색과 모양으로 구별한다. 스레드는 흰 바탕의 @, 인스타그램은 분홍 바탕의 카메라다. */
export function ChannelMark({ channel, large }: { channel: Channel; large?: boolean }) {
  const tile = channel === "스레드" ? "bg-ink text-page" : "bg-instagram text-white";
  const icon = large ? "size-5" : "size-3";
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center ${large ? "size-8 rounded-lg" : "size-4.5 rounded-[5px]"} ${tile}`}
    >
      {channel === "스레드" ? (
        <AtSign className={icon} strokeWidth={2.75} />
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className={icon}>
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" />
        </svg>
      )}
    </span>
  );
}

export function ChannelName({ channel }: { channel: Channel }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-body whitespace-nowrap">
      <ChannelMark channel={channel} />
      {channel}
    </span>
  );
}
