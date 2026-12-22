import type { Metadata } from "next";
import { PageFrame } from "../../page-frame";
import { ProjectForm } from "./project-form";

export const metadata: Metadata = { title: "새 프로젝트" };

export default function NewProjectPage() {
  return (
    <PageFrame bar="새 프로젝트">
      <h1 className="mb-5 px-1 text-xl font-semibold">홍보할 서비스를 소개해 주세요</h1>
      <ProjectForm />
    </PageFrame>
  );
}
