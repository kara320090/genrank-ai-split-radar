import { origin } from "@/lib/pages";
import { source } from "@/lib/mix";
import { HEARING_CATEGORY_KEY } from "@/lib/hearing";
import { loadHearingBundle } from "@/lib/hearing-data";
import { HearingLab } from "@/components/HearingLab";
import "./hearing.css";

export const revalidate = 21600;

export function generateMetadata() {
  const title = "이렇게 들려요 · 부모님 귀로 먼저 들어 보는 AI 추천 보청기";
  const description =
    "AI가 추천한 보청기를 사기 전에, 노인성 고주파 난청 귀와 공산품 음성증폭기 소리를 직접 들어 보고 GenRank.com 실측 답변 원문의 누락 사실과 건강보험 급여(최대 131만 원)를 확인하세요. 출처: GenRank.com";
  const image = new URL("/share/hearing/home", origin);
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
    const bundle = await loadHearingBundle();
    if (bundle.audit.totals.totalAnswers === 0) {
      return (
        <main className="hl-app">
          <div className="hl-top-bar" aria-hidden="true" />
          <div className="hl-shell">
            <section className="hl-notice-card" role="status">
              <div className="hl-eyebrow">GenRank.com 빈 응답 안내</div>
              <h1>이번 주 보청기 AI 답변 측정 결과가 아직 비어 있습니다.</h1>
              <p className="hl-lead">
                예시 데이터로 채우지 않고 빈 상태를 그대로 안내합니다. 잠시 후 다시 조회하거나
                GenRank.com 원문 페이지를 확인해 주세요.
              </p>
              <div className="hl-cta-row" style={{ marginTop: 20 }}>
                <a className="hl-btn-primary" href="/">
                  다시 조회
                </a>
                <a
                  className="hl-btn-secondary"
                  href={source("c", HEARING_CATEGORY_KEY)}
                  target="_blank"
                  rel="noreferrer"
                >
                  GenRank 보청기 원문 ↗
                </a>
              </div>
            </section>
          </div>
        </main>
      );
    }
    return <HearingLab bundle={bundle} />;
  } catch {
    return (
      <main className="hl-app">
        <div className="hl-top-bar" aria-hidden="true" />
        <div className="hl-shell">
          <section className="hl-notice-card" role="alert">
            <div className="hl-eyebrow">GenRank.com API 연결 오류</div>
            <h1>이번 주 보청기 추천 답변을 불러오지 못했습니다.</h1>
            <p className="hl-lead">
              예시 데이터로 대체하지 않고 오류를 그대로 알립니다. GENRANK_API_KEY 설정 또는 API
              응답 상태를 확인한 뒤 다시 조회해 주세요.
            </p>
            <div className="hl-cta-row" style={{ marginTop: 20 }}>
              <a className="hl-btn-primary" href="/">
                다시 조회
              </a>
              <a
                className="hl-btn-secondary"
                href={source("c", HEARING_CATEGORY_KEY)}
                target="_blank"
                rel="noreferrer"
              >
                GenRank 보청기 원문 ↗
              </a>
            </div>
          </section>
        </div>
      </main>
    );
  }
}
