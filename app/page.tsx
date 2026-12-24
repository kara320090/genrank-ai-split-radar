import { origin } from "@/lib/pages";
import { source } from "@/lib/mix";
import { loadTowerCategory } from "@/lib/tower-data";
import { TowerChecker } from "@/components/TowerChecker";
import "./tower.css";

export const revalidate = 21600;

export function generateMetadata() {
  const title = "타워 못 들어가요 · AI가 추천한 도심차, 기계식 주차장에 들어갈까?";
  const description =
    "GenRank.com AI 추천 전기차·SUV·세단 45종을 국토교통부 주차장법 시행규칙 제16조의2 기계식 주차장 규격 및 제조사 공식 제원표와 실시간 대조합니다. 출처: GenRank.com";
  const image = new URL("/share/home", origin);
  return {
    title,
    description,
    alternates: { canonical: origin },
    openGraph: {
      title,
      description,
      url: origin,
      locale: "ko_KR",
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image" as const, title, description, images: [image] },
  };
}

export default async function HomePage() {
  try {
    const data = await loadTowerCategory("products-vehicles-ev");
    return (
      <TowerChecker
        cat={data.cat}
        label={data.label}
        period={data.period}
        week={data.week}
        stale={data.stale}
        entries={data.entries}
      />
    );
  } catch {
    return (
      <main className="tower-app">
        <div className="tower-hazard-strip" aria-hidden="true" />
        <div className="tower-shell">
          <section className="tower-hero" role="alert">
            <div className="tower-eyebrow">GenRank.com API 연결 오류</div>
            <h1>이번 주 차량 추천 데이터를 불러오지 못했습니다.</h1>
            <p className="tower-stat-line">
              예시 데이터로 대체하지 않고 오류를 그대로 알립니다. GENRANK_API_KEY 설정 또는 API
              응답 상태를 확인한 뒤 다시 조회해 주세요.
            </p>
            <div className="tower-actions" style={{ marginTop: 18 }}>
              <a className="btn-primary" href="/">
                다시 조회
              </a>
              <a
                className="btn-outline"
                href={source("c", "products-vehicles-ev")}
                target="_blank"
                rel="noreferrer"
              >
                GenRank.com 전기차 원문 ↗
              </a>
            </div>
          </section>
        </div>
      </main>
    );
  }
}
