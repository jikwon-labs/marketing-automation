import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "모락", template: "%s | 모락" },
  description: "인스타그램과 스레드 콘텐츠 마케팅을 프로젝트별로 관리합니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
