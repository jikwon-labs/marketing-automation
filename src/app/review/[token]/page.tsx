import Image from "next/image";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { primaryButton } from "@/app/styles";
import { sentences } from "@/lib/studio";
export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" as const };
async function comment(token: string, line: number, form: FormData) {
  "use server";
  const sql = db();
  const text = z.string().trim().min(1).max(500).parse(form.get("text"));
  const [row] = await sql`select body from private.preview where id=${z.uuid().parse(token)} and expires>now()`;
  if (!row || !Number.isInteger(line) || !sentences(row.body)[line]) notFound();
  await sql`insert into private.feedback(preview,sentence,body) select id,${line},${text} from private.preview where id=${token} and expires>now() and (select count(*) from private.feedback where preview=${token})<100`;
  revalidatePath("/review/" + token);
}
export default async function Review({ params }: PageProps<"/review/[token]">) {
  const { token } = await params;
  if (!z.uuid().safeParse(token).success) notFound();
  const [row] = await db()<
    { body: string; media: { images: { alt: string }[]; video?: string } | null }[]
  >`select body,media from private.preview where id=${token} and expires>now()`;
  if (!row) notFound();
  const comments = await db()`select body,sentence from private.feedback where preview=${token} order by created`;
  return (
    <main className="mx-auto max-w-xl space-y-4 px-5 py-16">
      <h1 className="text-xl font-semibold">콘텐츠 미리보기</h1>
      <p className="text-muted">이 링크를 열 수 있는 사람은 누구나 의견을 볼 수 있습니다. 개인정보는 적지 마세요.</p>
      {row.media?.images.map(({ alt }, index) => (
        <Image key={index} src={`/review/${token}/media/${index}`} unoptimized width={640} height={640}
          alt={alt} className="h-auto w-full rounded-lg" />
      ))}
      {row.media?.video && (
        <video className="max-h-96 w-full rounded-lg" controls playsInline preload="metadata" src={`/review/${token}/media/video`} />
      )}
      {sentences(row.body).map((sentence, i) => (
        <section className="space-y-2 rounded-xl border border-line p-4" key={i}>
          <p className="text-lg text-ink">{sentence}</p>
          <div className="h-24 overflow-y-auto space-y-2" tabIndex={0} aria-label="문장에 남긴 의견">
            {comments
              .filter((c) => c.sentence === i)
              .map((c, j) => (
                <p key={j} className="border-l-2 border-accent pl-3">
                  {c.body}
                </p>
              ))}
          </div>
          <form className="flex gap-2" action={comment.bind(null, token, i)}>
            <input
              name="text"
              required
              maxLength={500}
              className="min-w-0 flex-1 rounded-lg bg-raised px-3"
              placeholder="이 문장에 의견 남기기"
            />
            <button className={primaryButton}>등록</button>
          </form>
        </section>
      ))}
    </main>
  );
}
