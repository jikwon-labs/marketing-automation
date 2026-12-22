"use client";

import { primaryButton } from "../styles";

export default function AppError() {
  return (
    <div className="mx-auto w-full max-w-[37rem] px-5 pt-10 md:pt-32">
      <h1 className="text-xl font-semibold">문제가 발생했습니다</h1>
      <p className="mt-1.5 mb-5">저장된 내용은 유지됩니다.</p>
      <button type="button" onClick={() => window.location.reload()} className={primaryButton}>
        다시 시도
      </button>
    </div>
  );
}
