import { Plus } from "lucide-react";
import Link from "next/link";
import { primaryButton } from "../styles";

export function PostsHeader({ title }: { title: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <h1 className="mr-auto px-1 text-xl font-semibold">{title}</h1>
      <Link href="/demo/write" className={`${primaryButton} gap-1`}>
        <Plus aria-hidden className="size-4" />
        직접 작성
      </Link>
    </div>
  );
}
