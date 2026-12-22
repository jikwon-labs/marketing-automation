import { listProjects } from "@/lib/projects";
import { ProjectNav } from "./project-nav";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="md:flex">
      <ProjectNav projects={await listProjects()} />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
