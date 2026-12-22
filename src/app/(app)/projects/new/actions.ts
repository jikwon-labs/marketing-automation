"use server";

import { db, save, activity } from "@/lib/db";
import { initial } from "@/lib/studio";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseProject, type ProjectErrors, type ProjectValues } from "@/lib/project-input";
import { requireUser } from "@/lib/supabase/server";

export type NewProjectState = { values: ProjectValues; errors: ProjectErrors; failed?: boolean };

export async function createProject(_previous: NewProjectState, formData: FormData): Promise<NewProjectState> {
  const { userId } = await requireUser();
  const parsed = parseProject(formData);
  if (!parsed.ok) return { values: parsed.values, errors: parsed.errors };

  const failed = { values: parsed.values, errors: {}, failed: true };
  const { name, features, mood, link } = parsed.data;
  const id = await db()
    .begin(async (sql) => {
      const [member] =
        await sql`select workspace_id from public.workspace_member where user_id=${userId} order by created_at limit 1 for update`;
      if (!member) return null;
      const [other] = await sql`select brand from private.access where person=${userId} limit 1`;
      const [project] = await sql<{ id: string }[]>`insert into public.brand(workspace_id,name,features,mood,link_url)
       values(${member.workspace_id},${name},${features},${mood},${link}) returning id`;
      await save(sql, project.id, { ...initial(), setup: other ? 0 : 2 });
      await activity(sql, project.id, userId, "프로젝트 생성");
      return project.id;
    })
    .catch(() => null);
  if (!id) return failed;
  revalidatePath("/", "layout");
  redirect(`/projects/${id}`);
}
