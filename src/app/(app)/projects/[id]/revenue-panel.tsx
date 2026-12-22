"use client";
import { useState, useTransition } from "react";
import { quietButton } from "@/app/styles";
import { money } from "@/lib/revenue-format";
import { muted, panel, row, useSpace } from "./shared";
import { createRevenueKey } from "./revenue-action";

export function RevenuePanel() {
  const { brand, version, revenueKey, revenueReady } = useSpace();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [key, setKey] = useState("");
  const [message, setMessage] = useState("");
  function issue() {
    if (revenueKey && !confirm) {
      setConfirm(true);
      return;
    }
    setMessage("");
    start(async () => {
      try {
        const result = await createRevenueKey(brand.id, version, revenueKey);
        if (result.key) setKey(result.key);
        else setMessage(result.error ?? "키 발급 결과를 확인해 주세요.");
      } catch {
        setMessage("응답이 끊겼습니다. 새로고침 후 키가 발급됐다면 교체해 주세요.");
      }
      setConfirm(false);
    });
  }
  return (
    <section className={panel + " wrap-anywhere"}>
      <h2>서버 확인 매출 · {revenueKey ? "키 발급됨" : "연결 전"}</h2>
      <p className={muted}>결제 서버에서 서명한 결제와 환불만 집계합니다. 브라우저에서 센 결제 횟수는 합산하지 않습니다.</p>
      {!revenueReady ? (
        <p className={muted}>서버에 토큰 암호화 키(TOKEN_KEY)를 설정해 주세요.</p>
      ) : !brand.owner ? (
        <p className={muted}>프로젝트 소유자가 서명 키를 관리합니다.</p>
      ) : key ? (
        <>
          <p>지금만 볼 수 있습니다. 결제 서버의 비밀 설정에 복사한 뒤 닫아 주세요.</p>
          <code className="block select-all break-all">{key}</code>
          <button className={quietButton} type="button" onClick={() => setKey("")}>키 닫기</button>
        </>
      ) : (
        <>
          {confirm && <p className="text-warn">교체하면 이전 키는 즉시 만료됩니다. 새 키를 결제 서버에 넣어야 다시 집계됩니다.</p>}
          <div className={row}>
            <button className={quietButton} type="button" disabled={pending} onClick={issue}>
              {pending ? "발급 중" : confirm ? "지금 교체" : revenueKey ? "서명 키 교체" : "서명 키 만들기"}
            </button>
            {confirm && <button className={quietButton} type="button" disabled={pending} onClick={() => setConfirm(false)}>취소</button>}
          </div>
        </>
      )}
      {message && <p role="alert">{message}</p>}
      <details className={muted + " space-y-2"}>
        <summary className="cursor-pointer">결제 서버 연결 방법</summary>
        <p>모락의 POST /api/revenue 주소로 JSON을 보내세요. 서명 키를 브라우저에 넣지 마세요.</p>
        <p>프로젝트 번호(brand) · {brand.id}</p>
        <p>link는 방문 주소의 utm_content이고 event는 결제나 환불마다 새로 만든 UUID입니다. 재전송할 때는 같은 번호를 쓰세요.</p>
        <p>kind는 purchase 또는 refund입니다. currency는 KRW나 USD 같은 대문자 코드입니다. amount는 원이나 센트 등 최소 단위의 양의 정수입니다. 구매자 정보는 보내지 마세요.</p>
        <p>x-morak-timestamp에 현재 Unix 초를 넣으세요. 시각 차이는 5분까지 허용됩니다.</p>
        <p>x-morak-signature에는 시각과 마침표, JSON 원문을 순서대로 이어 서명한 HMAC-SHA256 값을 소문자 16진수로 넣으세요.</p>
      </details>
    </section>
  );
}

export function LinkRevenue({ totals }: { totals: { currency: string; sales: string; refunds: string }[] }) {
  return (
    <div className="space-y-1 wrap-anywhere">
      <h3>서버 확인 · 매출과 환불</h3>
      {!totals.length && <p className={muted}>서버에서 확인한 결제와 환불이 없습니다.</p>}
      {totals.map(({ currency, sales, refunds }) => (
        <p key={currency} className="tabular-nums">
          매출 {money(sales, currency)} · 환불 {money(refunds, currency)} · 순매출{" "}
          {money(String(BigInt(sales) - BigInt(refunds)), currency)}
        </p>
      ))}
    </div>
  );
}
