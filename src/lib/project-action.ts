import "server-only";
import { z } from "zod";
import { db, access, studio, type Tx, type Access } from "./db";
import { ensure } from "./input";
import type { Studio } from "./studio";
import { requireUser } from "./supabase/server";

type Project = { sql: Tx; b: Access; user: string; s: Studio; version: number };

// 외부 요청은 이 함수가 반환된 뒤 실행한다. 상태 변경은 콜백 안에서 save로 저장한다.
export async function withProject<T>(
  id: string,
  version: number,
  task: (project: Project) => Promise<T>,
  ownerOnly = false,
) {
  const { userId: user } = await requireUser();
  z.uuid().parse(id);
  z.int().nonnegative().parse(version);
  return db().begin(async (sql) => {
    const b = await access(sql, id, user, true);
    ensure(b, "프로젝트 접근 권한이 없습니다.");
    ensure(!ownerOnly || b.owner, "소유자만 할 수 있습니다.");
    const state = await studio(sql, id);
    ensure(state.version === version, "프로젝트 내용이 바뀌었습니다. 최신 내용을 확인해 주세요.");
    return task({ sql, b, user, ...state });
  });
}
