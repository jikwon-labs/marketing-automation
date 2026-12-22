import Link from "next/link";
import { primaryButton } from "../styles";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-[37rem] px-5 pt-10 md:pt-32">
      <h1 className="mb-5 text-xl font-semibold">프로젝트를 찾을 수 없습니다</h1>
      <Link href="/" className={primaryButton}>
        내 프로젝트로 이동
      </Link>
    </div>
  );
}
