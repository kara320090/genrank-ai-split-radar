import type { Metadata } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import "./lab.css";
import "./proof.css";

export const metadata: Metadata = {
  title: "보도자료 교정실 | AI 편향 레이더",
  description:
    "보도자료 속 비교 문장을 검산하고 반례를 확인할 자료를 찾습니다. 출처: GenRank.com",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-[#f7f8f4] font-sans text-[#0F172A] antialiased">
        {children}
      </body>
    </html>
  );
}
