"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseProject, type ProjectErrors, type ProjectValues } from "@/lib/project-input";
import { requireUser } from "@/lib/supabase/server";

export type NewProjectState = { values: ProjectValues; errors: ProjectErrors; failed?: boolean };

export async function createProject(_previous: NewProjectState, formData: FormData): Promise<NewProjectState> {
  const { supabase, userId } = await requireUser();
  const parsed = parseProject(formData);
  if (!parsed.ok) return { values: parsed.values, errors: parsed.errors };

  const failed = { values: parsed.values, errors: {}, failed: true };
  const { data: member, error: memberError } = await supabase
    .from("workspace_member")
    .select("workspace_id")
    .eq("user_id", userId)
    .order("created_at")
    .limit(1)
    .single();
  if (memberError) {
    console.error("작업 공간 읽기 실패", memberError.code);
    return failed;
  }

  const { link, ...fields } = parsed.data;
  const { data: project, error } = await supabase
    .from("brand")
    .insert({ workspace_id: member.workspace_id, ...fields, link_url: link })
    .select("id")
    .single();
  if (error) {
    console.error("프로젝트 저장 실패", error.code);
    return failed;
  }
  revalidatePath("/", "layout");
  redirect(`/projects/${project.id}`);
}
