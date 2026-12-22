import Link from "next/link";
import { primaryButton } from "./styles";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 pb-[12vh]">
      <div className="w-full max-w-sm">
        <h1 className="text-xl font-semibold">페이지를 찾을 수 없습니다</h1>
        <p className="mt-1.5 mb-5">주소가 변경되었거나 잘못 입력되었을 수 있습니다.</p>
        <Link href="/" className={primaryButton}>
          처음으로
        </Link>
      </div>
    </main>
  );
}
