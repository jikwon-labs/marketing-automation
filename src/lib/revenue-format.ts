// DB 합계는 안전 정수 범위를 넘을 수 있어 끝까지 정수와 문자열로 처리한다.
export function money(amount: string, code: string) {
  const digits = new Intl.NumberFormat("ko-KR", { style: "currency", currency: code })
    .resolvedOptions().maximumFractionDigits ?? 2;
  const negative = amount.startsWith("-");
  const raw = (negative ? amount.slice(1) : amount).padStart(digits + 1, "0");
  const whole = digits ? raw.slice(0, -digits) : raw;
  const fraction = digits ? "." + raw.slice(-digits) : "";
  return (negative ? "-" : "") + BigInt(whole).toLocaleString("ko-KR") + fraction + " " + code;
}
