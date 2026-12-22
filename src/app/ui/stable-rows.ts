"use client";

import { useState } from "react";

/** 읽는 중인 항목의 순서를 유지하고 새 항목은 뒤에 붙인다. 최신순은 사용자가 선택할 수 있다. */
export function useStableRows<T extends { id: string }>(rows: T[], group = "") {
  const ids = rows.map((row) => row.id);
  const [order, setOrder] = useState({ group, ids });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const previous = new Set(order.ids);
  const next = order.group === group
    ? [...order.ids.filter((id) => byId.has(id)), ...ids.filter((id) => !previous.has(id))]
    : ids;
  if (order.group !== group || next.length !== order.ids.length || next.some((id, index) => id !== order.ids[index])) {
    setOrder({ group, ids: next });
  }
  return {
    rows: next.map((id) => byId.get(id)!),
    reordered: next.some((id, index) => id !== ids[index]),
    reset: () => setOrder({ group, ids }),
  };
}
