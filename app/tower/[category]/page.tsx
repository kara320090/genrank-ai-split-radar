import { notFound } from "next/navigation";
import { origin } from "@/lib/pages";
import { source } from "@/lib/mix";
import { VEHICLE_CATEGORIES } from "@/lib/tower";
import { isVehicleCategory, loadTowerCategory } from "@/lib/tower-data";
import { TowerChecker } from "@/components/TowerChecker";
import "../../tower.css";

export const revalidate = 21600;
type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props) {
  const { category } = await params;
  if (!isVehicleCategory(category)) notFound();
  const label = VEHICLE_CATEGORIES[category];
  const title = `${label} · 타워 못 들어가요 | 기계식 주차장 진입 판정`;
  const description = `GenRank.com AI가 추천한 ${label} 상위 15종을 주차장법 시행규칙 제16조의2 기계식 주차장 규격과 공식 제원표로 즉시 판정합니다. 출처: GenRank.com`;
  const url = new URL(`/tower/${category}`, origin);
  const image = new URL(`/share/tower/${category}`, origin);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      locale: "ko_KR",
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image" as const, title, description, images: [image] },
  };
}

export default async function TowerCategoryPage({ params }: Props) {
  const { category } = await params;
  if (!isVehicleCategory(category)) notFound();
  try {
    const data = await loadTowerCategory(category);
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
            <h1>GenRank.com API에서 {VEHICLE_CATEGORIES[category]} 데이터를 불러오지 못했습니다.</h1>
            <div className="tower-actions" style={{ marginTop: 18 }}>
              <a className="btn-primary" href={`/tower/${category}`}>
                다시 조회
              </a>
              <a
                className="btn-outline"
                href={source("c", category)}
                target="_blank"
                rel="noreferrer"
              >
                GenRank.com 원문 ↗
              </a>
            </div>
          </section>
        </div>
      </main>
    );
  }
}
