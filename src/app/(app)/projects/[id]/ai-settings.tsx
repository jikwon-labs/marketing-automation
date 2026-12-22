"use client";
import { useState, useTransition } from "react";
import { aiLabels, aiProviders, type AiProvider } from "@/lib/ai-providers";
import { primaryButton, quietButton } from "@/app/styles";
import { field, muted, panel, row, sub, useSpace } from "./shared";
import { updateAI } from "./ai-actions";

const usd = (amount: number) => "$" + (amount / 1_000_000).toLocaleString("ko-KR", {
  minimumFractionDigits: 2, maximumFractionDigits: 6,
});

export function AiSettings() {
  const { brand, version, ai, aiProvider, aiManagement, name, pending } = useSpace();
  const [choice, setChoice] = useState<AiProvider | null>(null);
  const [busy, start] = useTransition();
  const [replace, setReplace] = useState(false);
  const [message, setMessage] = useState("");
  if (!aiManagement) return (
    <section className={panel}>
      <h2 className={sub}>AI 연결</h2>
      <p>{aiProvider ? (ai ? "팀에서 함께 쓰는 인증 방식 · " + aiLabels[aiProvider] : "서버에 AI 실행 설정이 필요합니다.") : "AI 연결 전입니다. 기본 문안으로 시작할 수 있습니다."}</p>
      <p className={muted}>프로젝트 소유자가 연결과 한도를 관리합니다.</p>
    </section>
  );
  const { limit, runs, ready, codexReady, usage } = aiManagement;
  const editing = !aiProvider || replace;
  const provider = editing ? choice ?? aiProvider ?? "claude" : aiProvider;
  const codex = provider === "codex";
  const blocked = codex && !codexReady;
  const count = usage.reduce((sum, u) => sum + (u.provider === "codex" ? u.requests : 0), 0);
  const spent = usage.reduce((sum, u) => sum + u.spent, 0);
  const held = usage.reduce((sum, u) => sum + u.held, 0);
  const disabled = pending || busy;
  function submit(input: Parameters<typeof updateAI>[2]) {
    setMessage("");
    start(async () => {
      try {
        const result = await updateAI(brand.id, version, input);
        if (result.error) return setMessage(result.error);
        setChoice(null);
        setReplace(false);
        setMessage(input.op === "delete" ? "연결을 삭제했습니다." : input.op === "budget" ?
          "월 한도를 저장했습니다." : "인증 정보를 저장했습니다. 첫 AI 요청에서 유효한지 확인합니다.");
      } catch {
        setMessage("저장 결과를 확인하지 못했습니다. 새로고침해 주세요.");
      }
    });
  }
  return (
    <section id="ai-settings" className={panel + " scroll-mt-20 wrap-anywhere"}>
      <h2 className={sub}>AI 연결 · {aiProvider ? aiLabels[aiProvider] + " 등록됨" : "등록 전"}</h2>
      <p className={muted}>팀원과 자동 초안이 같은 AI를 사용합니다. 연결 전에는 기본 문안을 만듭니다.</p>
      {!ready && <p className="text-warn">서버에 암호화 키(TOKEN_KEY)를 설정해 주세요.</p>}
      {(ready || aiProvider) && (
        <form key={String(aiProvider) + limit + ":" + runs} className="space-y-3" autoComplete="off" action={(form) => {
          const budget = codex ? { runs: String(form.get("budget")) } : { dollars: String(form.get("budget")) };
          if (!editing) submit({ op: "budget", ...budget });
          else submit({ op: aiProvider ? "replace" : "create", provider, ...budget, key: String(form.get("secret")) });
        }}>
          {editing && (
            <label className="block">
              연결 방식
              <select name="provider" className={field} value={provider}
                onChange={(e) => { setChoice(e.target.value as AiProvider); setMessage(""); }}>
                {aiProviders.map((p) => <option key={p} value={p}>{aiLabels[p]}</option>)}
              </select>
            </label>
          )}
          {codex && <p className={muted}>ChatGPT Business·Enterprise에서 발급한 Codex 전용 액세스 토큰만 사용하세요. 브라우저 로그인 정보는 입력하지 마세요.</p>}
          {blocked && <p className="text-warn">서버에 전용 Codex 실행 환경(MORAK_CODEX_IMAGE)을 설정해야 합니다.</p>}
          {editing && !blocked && (
            <label className="block" key={provider}>
              {replace ? "새 " : ""}{aiLabels[provider]}
              <input className={field} name="secret" type="password" autoComplete="new-password" required maxLength={codex ? 4096 : 507} />
              <span className={muted}>암호화해 저장하며 소유자도 다시 볼 수 없습니다.</span>
            </label>
          )}
          {replace && aiProvider !== provider && <p className="text-warn">저장하면 기존 연결을 교체하고 이후 요청부터 선택한 AI에 보냅니다. 이번 달 사용량은 유지됩니다.</p>}
          <label className="block" key={String(codex)}>
            {codex ? "월 실행 한도(회)" : "월 예산(미국 달러)"}
            <input className={field + " max-w-52"} name="budget" type="number" required min="0"
              step={codex ? 1 : 0.01} max={codex ? 100000 : 10000}
              defaultValue={codex ? runs ?? "" : limit === null || runs !== null ? "" : (limit / 1_000_000).toFixed(2)} />
          </label>
          <p className={muted}>0으로 설정하면 수동·자동 AI 요청이 모두 중지됩니다. 매월 1일 한국 시간 0시에 한도가 갱신됩니다.</p>
          <div className={row}>
            <button disabled={disabled || (editing && blocked)} className={primaryButton}>
              {editing ? (replace ? "새 연결 저장" : "등록") : codex ? "한도 저장" : "예산 저장"}
            </button>
            {aiProvider && ready && <button type="button" className={quietButton} disabled={disabled}
              onClick={() => { setReplace(!replace); setChoice(null); setMessage(""); }}>{replace ? "교체 취소" : "연결 교체"}</button>}
            {aiProvider && <button type="button" className={quietButton + " text-danger"} disabled={disabled}
              onClick={() => {
                if (window.confirm("이 프로젝트에서 AI 연결을 삭제할까요? 이번 달 사용량은 유지되고, 이후 기본 문안을 만듭니다."))
                  submit({ op: "delete" });
              }}>연결 삭제</button>}
          </div>
        </form>
      )}
      <p role="status">{busy ? "저장 중입니다." : message}</p>
      {(aiProvider || usage.length > 0) && (
        <div className="space-y-2 border-t border-line pt-3">
          <h3 className={sub}>이번 달 사용량</h3>
          {(runs !== null || count > 0) && <p>Codex {count}회 실행{runs !== null && " · 남은 횟수 " + Math.max(0, runs - count) + "회"}</p>}
          {((limit !== null && runs === null) || spent + held > 0) &&
            <p>API 예상 비용 {usd(spent)} · 보류 {usd(held)}{limit !== null && runs === null && " · 남은 예산 " + usd(Math.max(0, limit - spent - held))}</p>}
          {runs !== null && runs <= count && <p className="text-warn">남은 횟수가 없어 Codex 실행을 중지했습니다.</p>}
          {limit !== null && runs === null && limit <= spent + held && <p className="text-warn">남은 예산이 없어 AI 요청을 중지했습니다.</p>}
          {usage.map((u) => (
            <div className={row + " justify-between"} key={(u.person ?? "system") + u.provider}>
              <span>{u.person ? name(u.person) : "자동 초안"} · {aiLabels[u.provider]}</span>
              <span>{u.requests}회 · {u.tokens.toLocaleString("ko-KR")}토큰
                {u.provider !== "codex" && " · " + usd(u.spent)}{u.held > 0 && " · 보류 " + usd(u.held)}</span>
            </div>
          ))}
          {(runs !== null || count > 0) && <p className={muted}>Codex는 결과를 확인하지 못한 실행도 1회로 셉니다. 실제 크레딧은 ChatGPT에서 확인하세요.</p>}
          {(runs === null || spent + held > 0) && <p className={muted}>API 요청 전에 예상 최대 비용을 확보합니다. 응답을 확인하지 못한 금액은 월말까지 보류합니다. 추정액은 실제 청구액과 다를 수 있습니다.</p>}
        </div>
      )}
    </section>
  );
}
