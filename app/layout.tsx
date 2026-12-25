import type { Metadata } from "next";
import { origin } from "@/lib/site";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import "./hearing.css";

export const metadata: Metadata = {
  metadataBase: origin,
  title: "이렇게 들려요 · 부모님 귀로 먼저 들어 보는 AI 추천 보청기",
  description:
    "AI가 추천한 보청기를 사기 전에, 10초 받아쓰기로 노인성 고주파 난청 귀를 직접 듣고 GenRank.com 4주 누적 답변 원문 실측과 건강보험 급여(최대 131만 원)를 확인하세요. 출처: GenRank.com",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-[#f9f6f0] font-sans text-[#1c1917] antialiased">
        {children}
      </body>
    </html>
  );
}
