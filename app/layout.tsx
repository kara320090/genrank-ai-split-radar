import type { Metadata } from "next";
import { origin } from "@/lib/pages";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import "./lab.css";
import "./proof.css";

export const metadata: Metadata = {
  metadataBase: origin,
  title: "미결 사건부 · AI 언급 기록으로 푸는 교실 추리극",
  description:
    "미디어 수업 첫 3분, 단서를 하나씩 열어 이름을 밝혀 보세요. 증거 불충분도 정답입니다. 출처: GenRank.com",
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
