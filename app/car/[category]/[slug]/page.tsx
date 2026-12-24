import { notFound } from "next/navigation";
import { origin } from "@/lib/pages";
import { source } from "@/lib/mix";
import {
  DEFAULT_PRESET_ID,
  VEHICLE_CATEGORIES,
  evaluateParking,
  formatFailureBadge,
  getPreset,
  lookupVehicleSpec,
} from "@/lib/tower";
import { isVehicleCategory, loadCarDetail } from "@/lib/tower-data";
import { CarDetailView } from "@/components/CarDetailView";
import "../../../tower.css";

export const revalidate = 21600;
type Props = { params: Promise<{ category: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { category, slug } = await params;
  if (!isVehicleCategory(category)) notFound();
  const decoded = (() => {
    try {
      return decodeURIComponent(slug);
    } catch {
      return slug;
    }
  })();
  const spec = lookupVehicleSpec(decoded);
  const preset = getPreset(DEFAULT_PRESET_ID);
  const badge = spec ? formatFailureBadge(evaluateParking(spec, preset)) : "제원 확인 필요";
  const label = VEHICLE_CATEGORIES[category];
  const title = `${decoded} · ${badge} (${preset.label}) | 타워 못 들어가요`;
  const description = spec
    ? `${decoded} (${spec.length}×${spec.width}×${spec.height}mm · ${spec.weight}kg) — 중형 기계식 ${badge}. 4종 법정 타워 판정과 ${label} 통과 대안 비교. 출처: GenRank.com`
    : `${decoded} 기계식 주차장 4종 진입 판정 및 GenRank.com AI 추천 기록.`;
  const encodedSlug = encodeURIComponent(decoded);
  const url = new URL(`/car/${category}/${encodedSlug}`, origin);
  const image = new URL(`/share/car/${category}/${encodedSlug}`, origin);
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

export default async function CarDetailPage({ params }: Props) {
  const { category, slug } = await params;
  if (!isVehicleCategory(category)) notFound();
  try {
    const { categoryData, entry, overview } = await loadCarDetail(category, slug);
    return (
      <CarDetailView
        cat={categoryData.cat}
        label={categoryData.label}
        period={categoryData.period}
        entry={entry}
        allEntries={categoryData.entries}
        overview={overview}
      />
    );
  } catch {
    return (
      <main className="tower-app">
        <div className="tower-hazard-strip" aria-hidden="true" />
        <div className="tower-shell">
          <section className="tower-hero" role="alert">
            <h1>차종 정보를 불러오지 못했습니다.</h1>
            <div className="tower-actions" style={{ marginTop: 18 }}>
              <a className="btn-primary" href={`/tower/${category}`}>
                목록으로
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
