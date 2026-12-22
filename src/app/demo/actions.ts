"use server";

import { redirect } from "next/navigation";
import { parseProject } from "@/lib/project-input";
import type { NewProjectState } from "../(app)/projects/new/actions";

// 아무것도 저장하거나 보내지 않는다.
export async function demoLogout() {
  redirect("/demo/login");
}

export async function demoCreateProject(_previous: NewProjectState, formData: FormData): Promise<NewProjectState> {
  const parsed = parseProject(formData);
  if (!parsed.ok) return { values: parsed.values, errors: parsed.errors };
  redirect("/demo/making");
}

/** 온보딩의 첫 단계. 검사만 하고 다음 단계로 보낸다. */
export async function demoStart(_previous: NewProjectState, formData: FormData): Promise<NewProjectState> {
  const parsed = parseProject(formData);
  if (!parsed.ok) return { values: parsed.values, errors: parsed.errors };
  redirect("/demo/experience");
}
