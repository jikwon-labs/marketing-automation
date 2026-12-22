import { requireUser } from "@/lib/supabase/server";
export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireUser();
  return children;
}
