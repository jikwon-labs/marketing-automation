import { DemoLinks } from "../demo-links";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { demoEnabled } from "@/lib/demo";
import { DemoProvider } from "./store";

export default async function DemoLayout({ children }: LayoutProps<"/demo">) {
  await connection();
  if (!demoEnabled()) notFound();
  return (
    <DemoProvider>
      {children}
      <DemoLinks />
    </DemoProvider>
  );
}
