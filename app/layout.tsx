import "pretendard/dist/web/static/pretendard.css";
import "./globals.css";
import "./phone.css";
import type { Metadata, Viewport } from "next";
import { origin } from "@/lib/site";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f4ed",
};

export const metadata: Metadata = {
  metadataBase: origin,
  title: {
    default: "책상 불빛 · 지금 이 책상, AI가 권한 스탠드 켜면 눈이 편할까?",
    template: "%s | 책상 불빛",
  },
  description:
    "GenRank.com 조명 실측 데이터와 KS A 3011 조도·3:1 눈부심 기준을 엮어, 지금 내 방 밝기에서 AI가 권한 스탠드가 눈이 편할지 카메라로 바로 재 보는 도구.",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "책상 불빛",
    title: "책상 불빛 · 지금 이 책상, AI가 권한 스탠드 켜면 눈이 편할까?",
    description:
      "방 밝기와 스탠드 높이로 KS A 3011 조도와 3:1 눈부심 대비를 즉시 판정합니다. 출처: GenRank.com",
    images: [{ url: "/share/home", width: 1200, height: 630, alt: "책상 불빛 대표 화면" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "책상 불빛 · AI 추천 스탠드 눈부심·조도 판정",
    description: "지금 내 방 밝기와 스탠드 높이로 KS A 3011 조도·3:1 대비를 바로 판정합니다.",
    images: ["/share/home"],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
