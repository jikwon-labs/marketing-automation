import "server-only";
import { cache } from "react";
import { requireUser } from "./supabase/server";

/** 내 프로젝트 목록. 최근에 만든 것이 먼저다. 한 요청 안에서는 한 번만 읽는다. */
export const listProjects = cache(async () => {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("brand").select("id, name").order("created_at", { ascending: false });
  if (error) throw new Error("프로젝트 목록을 읽지 못했습니다.", { cause: error });
  return data;
});
