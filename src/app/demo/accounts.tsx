"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { primaryButton, quietButton } from "../styles";
import type { Channel } from "@/lib/post-check";
import { ChannelMark } from "./channel";
import { useDemo } from "./store";

const ACCOUNTS: { channel: Channel; handle: string }[] = [
  { channel: "스레드", handle: "@example_receipt" },
  { channel: "인스타그램", handle: "@example_receipt" },
];

/** 연결 상태를 아직 건드리지 않았으면 connected 를 기본값으로 본다. */
export function AccountList({ connected = false }: { connected?: boolean }) {
  const { demo, connect } = useDemo();
  return (
    <>
      <ul className="divide-y divide-line rounded-xl border border-line bg-raised">
        {ACCOUNTS.map(({ channel, handle }) => {
          const on = demo.accounts[channel] ?? connected;
          return (
            <li key={channel} className="flex min-h-16 items-center gap-3 px-4">
              <ChannelMark large channel={channel} />
              <div className="min-w-0">
                <p className="font-medium text-ink">{channel}</p>
                {on && (
                  <p className="flex items-center gap-1.5 text-muted">
                    <Check aria-hidden className="size-4 text-ok" />
                    {handle}
                  </p>
                )}
              </div>
              <button type="button" onClick={() => connect(channel, !on)} aria-label={`${channel} ${on ? "연결 끊기" : "연결"}`} className={`${quietButton} ml-auto`}>
                {on ? "연결 끊기" : "연결"}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 px-1 text-muted">승인된 콘텐츠만 게시됩니다.</p>
    </>
  );
}

export function Accounts() {
  const { demo } = useDemo();
  return (
    <>
      <h1 className="mb-5 px-1 text-xl font-semibold">게시할 SNS 계정을 연결해 주세요</h1>
      <AccountList />
      {ACCOUNTS.some(({ channel }) => demo.accounts[channel]) && (
        <div className="mt-5 flex justify-end">
          <Link href="/demo/schedule" className={primaryButton}>
            예약하기
          </Link>
        </div>
      )}
    </>
  );
}
