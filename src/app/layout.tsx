import type { Metadata } from "next";
import { demoEnabled } from "@/lib/demo";
import { DemoLinks } from "./demo-links";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "마케팅 자동화", template: "%s | 마케팅 자동화" },
  description: "인스타그램과 스레드 콘텐츠 마케팅을 프로젝트별로 관리합니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body className="min-h-dvh antialiased">
        {children}
        {demoEnabled() && <DemoLinks />}
      </body>
    </html>
  );
}
