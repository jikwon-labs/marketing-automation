import { z } from "zod";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { connection } from "next/server";
export default async function Profile({ params }: PageProps<"/profile/[id]">) {
  await connection();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const links =
    await db()`select l.id,l.label,b.name from private.tracking l join public.brand b on b.id=l.brand where l.brand=${id} and listed order by l.created desc`;
  if (!links.length) notFound();
  return (
    <main className="mx-auto max-w-md space-y-3 px-5 pt-24 text-center">
      <h1 className="mb-8 text-2xl font-semibold">{links[0].name}</h1>
      {links.map((l) => (
        <a
          key={l.id}
          className="block rounded-xl border border-line-strong bg-raised px-5 py-4 hover:bg-hover"
          href={"/r/" + l.id}
        >
          {l.label}
        </a>
      ))}
    </main>
  );
}
