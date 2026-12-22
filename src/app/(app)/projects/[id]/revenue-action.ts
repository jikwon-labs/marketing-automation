"use server";
import { revalidatePath } from "next/cache";
import { InputError } from "@/lib/input";
import { issueRevenueKey } from "@/lib/revenue";

export async function createRevenueKey(id: string, version: number, replace: boolean) {
  try {
    const key = await issueRevenueKey(id, version, replace);
    revalidatePath("/projects/" + id);
    return { key };
  } catch (error) {
    return { error: error instanceof InputError ? error.message : "발급 결과를 확인할 수 없습니다. 새로고침한 뒤 발급 상태를 확인해 주세요." };
  }
}
