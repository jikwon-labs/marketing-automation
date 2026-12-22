import { listProjects } from "@/lib/projects";
import { ProjectNav } from "../../project-nav";
import type { Metadata } from "next";
import { PageFrame } from "../../page-frame";
import { ProjectForm } from "./project-form";

export const metadata: Metadata = { title: "새 프로젝트" };

export default async function NewProjectPage() {
  const projects = await listProjects();
  return (
    <div className="md:flex">
      <ProjectNav projects={projects} />
      <main className="min-w-0 flex-1">
        <PageFrame bar="새 프로젝트">
          {!projects.length && <p className="mb-2 px-1 text-muted">1 / 4 · 서비스 소개</p>}
          <h1 className="mb-5 px-1 text-xl font-semibold">홍보할 서비스를 소개해 주세요</h1>
          <ProjectForm />
        </PageFrame>
      </main>
    </div>
  );
}
