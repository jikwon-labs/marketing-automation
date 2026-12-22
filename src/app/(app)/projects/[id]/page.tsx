import { Link2, PenLine } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { PageFrame } from "../../page-frame";
import { ProjectTile } from "../../project-tile";

const getProject = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("brand")
    .select("name, features, mood, link_url")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("프로젝트를 읽지 못했습니다.", { cause: error });
  if (!data) notFound();
  return data;
});

export async function generateMetadata({ params }: PageProps<"/projects/[id]">): Promise<Metadata> {
  return { title: (await getProject((await params).id)).name };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  const project = await getProject(id);

  return (
    <PageFrame
      bar={
        <>
          <ProjectTile id={id} name={project.name} />
          <span className="truncate">{project.name}</span>
        </>
      }
    >
      <h1 className="px-1 text-xl font-semibold">{project.name}</h1>
      <div className="mt-5 space-y-2.5 rounded-xl border border-line bg-raised p-4">
        <p className="whitespace-pre-line">{project.features}</p>
        {project.link_url && (
          <p className="flex items-start gap-2">
            <Link2 aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
            <a
              href={project.link_url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 underline decoration-line-strong underline-offset-4 hover:text-ink"
            >
              {project.link_url}
            </a>
          </p>
        )}
        {project.mood && (
          <p className="flex items-start gap-2">
            <PenLine aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
            <span className="sr-only">콘텐츠 톤:</span>
            {project.mood}
          </p>
        )}
      </div>

      <h2 className="mt-9 px-1 font-medium text-muted">콘텐츠</h2>
      <p className="mt-2 border-t border-line px-1 pt-3.5">아직 등록된 콘텐츠가 없습니다. 콘텐츠 생성 기능은 준비 중입니다.</p>
    </PageFrame>
  );
}
