import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";

const notoSansKr = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sans-kr",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AI 편향 레이더 | GenRank.com API v2 기반 AI 추천 격차·출처 분석",
  description:
    "ChatGPT·Claude·Gemini 등 글로벌 AI와 네이버 AI 브리핑·AI탭 등 국내 포털 AI의 브랜드 추천 격차와 인용 출처를 비교 분석합니다. 출처: GenRank.com",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className={notoSansKr.variable}>
      <body className="min-h-screen bg-[#F8FAFC] font-sans text-[#0F172A] antialiased">
        {children}
      </body>
    </html>
  );
}
