import type { Metadata } from "next";
import Link from "next/link";
import { DeskLightApp } from "@/components/DeskLightApp";
import { loadLightBundle } from "@/lib/light-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "책상 불빛 · 지금 이 책상, AI가 권한 스탠드 켜면 눈이 편할까?",
  description:
    "지금 내 방 배경 밝기와 스탠드 높이에서 GenRank.com AI 추천 조명을 켜면 KS A 3011 조도 기준과 3:1 눈부심 한도를 통과하는지 바로 확인합니다.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "책상 불빛 · AI 추천 스탠드 조도·눈부심 판정",
    description: "방 밝기 측정 → 스탠드 높이 조절 → 3:1 눈부심 경고와 재측정 일정 저장까지.",
    images: [{ url: "/share/home", width: 1200, height: 630 }],
  },
};

export default async function HomePage() {
  let bundle = null;
  let loadError = false;
  try {
    bundle = await loadLightBundle();
  } catch {
    loadError = true;
  }

  return (
    <main className="dl-shell">
      <header className="dl-topbar">
        <div>
          <Link href="/" className="dl-brand">
            책상 불빛
          </Link>{" "}
          <span className="dl-brand-sub">KS A 3011 · GenRank 조명 실측</span>
        </div>
        <span className="dl-meta">
          {bundle ? `${bundle.weekStart} 측정 주 · ${bundle.audit.totalAnswers}건 응답` : "실측 연결 대기"}
        </span>
      </header>

      <div className="dl-hero-line">
        <h1 className="dl-title">지금 이 책상, AI가 권한 스탠드 켜면 눈이 편할까?</h1>
        <p className="dl-lead">
          카메라로 방 밝기를 재거나 불빛을 고르면, 책상 조도와 3:1 눈부심 대비를 바로 판정합니다.
        </p>
      </div>

      {loadError || !bundle ? (
        <section className="dl-card" role="alert">
          <h2 className="dl-section-title">GenRank 조명 데이터를 불러오지 못했습니다</h2>
          <p className="dl-note" style={{ marginBottom: 12 }}>
            임시 예시 데이터로 대신 표시하지 않습니다. 서버의 API 키 설정 또는 GenRank.com 응답 상태를 확인한 뒤
            다시 열어 주세요.
          </p>
          <div className="dl-inline-links">
            <Link href="/">다시 불러오기</Link>
            <a
              href="https://www.genrank.com/ko-kr/c/products-home-lighting"
              target="_blank"
              rel="noopener noreferrer"
            >
              GenRank 조명 원문 ↗
            </a>
          </div>
        </section>
      ) : (
        <DeskLightApp bundle={bundle} />
      )}
    </main>
  );
}
