import type { Metadata } from "next";
import { origin } from "@/lib/pages";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import "./lab.css";
import "./proof.css";

export const metadata: Metadata = {
  metadataBase: origin,
  title: "타워 못 들어가요 · AI가 추천한 도심차, 기계식 주차장에 들어갈까?",
  description:
    "GenRank.com AI 추천 전기차·SUV·세단 45종을 국토교통부 주차장법 시행규칙 제16조의2 기계식 주차장 규격과 공식 제원표로 즉시 판정합니다. 출처: GenRank.com",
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
