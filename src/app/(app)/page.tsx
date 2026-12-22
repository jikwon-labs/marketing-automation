import { redirect } from "next/navigation";
import { listProjects } from "@/lib/projects";

/** 첫 화면은 따로 없다. 최근 프로젝트로 보내고, 없으면 바로 만들게 한다. */
export default async function HomePage() {
  const [latest] = await listProjects();
  redirect(latest ? `/projects/${latest.id}` : "/projects/new");
}
