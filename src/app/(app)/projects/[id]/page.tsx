import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { listProjects } from "@/lib/projects";
import { loadSpace } from "@/lib/db";
import { StudioApp } from "./space";
import { available } from "@/lib/providers";
import { providers } from "@/lib/studio";

export default async function ProjectPage({ params, searchParams }: PageProps<"/projects/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { userId } = await requireUser();
  const [data, projects, query] = await Promise.all([loadSpace(id, userId), listProjects(), searchParams]);
  if (!data) notFound();
  return (
    <StudioApp
      key={id}
      {...data}
      projects={projects}
      connectError={query.error === "connect"}
      ai={!!(process.env.CLAUDE_MODEL && process.env.ANTHROPIC_API_KEY)}
      videoReady={!!process.env.SUPABASE_SERVICE_ROLE_KEY}
      mail={!!(process.env.RESEND_API_KEY && process.env.MAIL_FROM)}
      worker={!!process.env.CRON_SECRET}
      available={providers.filter(available)}
      view={typeof query.view === "string" ? query.view : "home"}
      member={typeof query.member === "string" ? query.member : ""}
    />
  );
}
