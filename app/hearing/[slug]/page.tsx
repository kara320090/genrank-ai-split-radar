import { notFound } from "next/navigation";
import { origin } from "@/lib/pages";
import { source } from "@/lib/mix";
import { HEARING_CATEGORY_KEY } from "@/lib/hearing";
import { loadHearingBundle } from "@/lib/hearing-data";
import { HearingLab } from "@/components/HearingLab";
import "../../hearing.css";

export const revalidate = 21600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  let questionText = decoded;
  let period = "최신 측정 주";
  let stats = "";
  try {
    const bundle = await loadHearingBundle();
    const q = bundle.audit.questions.find((item) => item.slug === decoded);
    if (q) {
      questionText = q.text;
      period = bundle.period;
      stats = `AI 답변 ${q.totals.totalAnswers}편 중 고주파 설명 ${q.totals.mentionsHighFreq}편, 급여 금액 명시 ${q.totals.mentionsNhisAmount}편. `;
    }
  } catch {}
  const title = `${questionText} · AI 답변 원문 실측 | 이렇게 들려요`;
  const description = `${stats}${period} 기준 노인성 고주파 난청 청각 체험과 국민건강보험 급여 확인. 출처: GenRank.com`;
  const url = new URL(`/hearing/${encodeURIComponent(decoded)}`, origin);
  const image = new URL(`/share/hearing/q/${encodeURIComponent(decoded)}`, origin);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      locale: "ko_KR",
      type: "article",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image" as const, title, description, images: [image] },
  };
}

export default async function HearingQuestionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  try {
    const bundle = await loadHearingBundle();
    const exists =
      bundle.audit.questions.some((q) => q.slug === decoded) ||
      bundle.questions.some((q) => q.slug === decoded);
    if (!exists) notFound();
    if (bundle.audit.totals.totalAnswers === 0) {
      return (
        <main className="hl-app">
          <div className="hl-top-bar" aria-hidden="true" />
          <div className="hl-shell">
            <section className="hl-notice-card" role="status">
              <div className="hl-eyebrow">GenRank.com 빈 응답 안내</div>
              <h1>이 질문의 AI 답변이 아직 수집되지 않았습니다.</h1>
              <div className="hl-cta-row" style={{ marginTop: 18 }}>
                <a className="hl-btn-primary" href="/">
                  전체 질문으로 돌아가기
                </a>
                <a className="hl-btn-secondary" href={source("q", decoded)} target="_blank" rel="noreferrer">
                  GenRank 질문 원문 ↗
                </a>
              </div>
            </section>
          </div>
        </main>
      );
    }
    return <HearingLab bundle={bundle} initialQuestionSlug={decoded} />;
  } catch (err) {
    if ((err as { digest?: string })?.digest?.includes("NEXT_HTTP_ERROR_FALLBACK")) throw err;
    return (
      <main className="hl-app">
        <div className="hl-top-bar" aria-hidden="true" />
        <div className="hl-shell">
          <section className="hl-notice-card" role="alert">
            <div className="hl-eyebrow">GenRank.com API 오류</div>
            <h1>질문별 AI 답변을 불러오지 못했습니다.</h1>
            <div className="hl-cta-row" style={{ marginTop: 18 }}>
              <a className="hl-btn-primary" href={`/hearing/${encodeURIComponent(decoded)}`}>
                다시 시도
              </a>
              <a className="hl-btn-secondary" href={source("c", HEARING_CATEGORY_KEY)} target="_blank" rel="noreferrer">
                GenRank 보청기 원문 ↗
              </a>
            </div>
          </section>
        </div>
      </main>
    );
  }
}
