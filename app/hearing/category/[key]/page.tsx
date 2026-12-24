import { notFound } from "next/navigation";
import { origin } from "@/lib/pages";
import { source } from "@/lib/mix";
import { HEARING_CATEGORY_KEY } from "@/lib/hearing";
import { loadHearingBundle } from "@/lib/hearing-data";
import "../../../hearing.css";

export const revalidate = 21600;

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const title = "보청기 상위 15종 · AI 추천 및 답변 누락 실측 | 이렇게 들려요";
  const description =
    "GenRank.com 보청기 카테고리 상위 15개 브랜드의 4주 AI 언급률과 답변 원문 실측 결과를 확인하세요. 출처: GenRank.com";
  const url = new URL(`/hearing/category/${encodeURIComponent(key)}`, origin);
  const image = new URL(`/share/hearing/cat/${encodeURIComponent(key)}`, origin);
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

export default async function HearingCategoryPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  if (key !== HEARING_CATEGORY_KEY) notFound();

  try {
    const bundle = await loadHearingBundle();
    const t = bundle.audit.totals;
    return (
      <main className="hl-app">
        <div className="hl-top-bar" aria-hidden="true" />
        <div className="hl-shell">
          <header className="hl-header">
            <a href="/" className="hl-brand">
              <strong>이렇게 들려요</strong>
              <span>보청기 카테고리 전체 요약</span>
            </a>
            <nav className="hl-nav" aria-label="주요 메뉴">
              <a href="/">청각 체험</a>
              <a href={`/hearing/category/${key}`} aria-current="page">
                브랜드 15종
              </a>
              <a href={source("c", key)} target="_blank" rel="noreferrer">
                GenRank 원문 ↗
              </a>
            </nav>
          </header>

          <section className="hl-hero">
            <div className="hl-eyebrow">
              {bundle.categoryLabel} · {bundle.period} · 출처: GenRank.com
            </div>
            <h1>AI가 추천한 보청기 브랜드 {bundle.brands.length}종</h1>
            <p className="hl-lead">
              전체 AI 답변 {t.totalAnswers}편 중 고주파 설명 {t.mentionsHighFreq}편, 건강보험 급여 금액 명시{" "}
              {t.mentionsNhisAmount}편, 공산품 음성증폭기 혼입 {t.mixesPsapAmplifier}편입니다.
            </p>
          </section>

          <section className="hl-section" style={{ marginTop: 12 }}>
            <h2>질문별 실측 페이지 ({bundle.audit.questions.length}개)</h2>
            <div className="hl-q-links" style={{ marginTop: 12 }}>
              {bundle.audit.questions.map((q) => (
                <a key={q.slug} href={`/hearing/${encodeURIComponent(q.slug)}`}>
                  {q.text} ({q.totals.totalAnswers}편) →
                </a>
              ))}
            </div>
          </section>

          <section className="hl-section">
            <h2>상위 브랜드 4주 언급 기록</h2>
            <div className="hl-table-wrap">
              <table className="hl-table">
                <thead>
                  <tr>
                    <th>순위</th>
                    <th>브랜드 / 제품</th>
                    <th>4주 언급률</th>
                    <th>원문 연결</th>
                  </tr>
                </thead>
                <tbody>
                  {bundle.brands.map((b, i) => (
                    <tr key={b.id}>
                      <td>{b.rank ?? i + 1}</td>
                      <th>
                        <a href={`/aid/${encodeURIComponent(b.slug)}`}>{b.name}</a>
                      </th>
                      <td>
                        {(b.overallRate * 100).toFixed(1)}% ({b.totalMentions}/{b.totalTrials})
                      </td>
                      <td>
                        <a href={`/aid/${encodeURIComponent(b.slug)}`}>상세 →</a>
                        <a className="hl-ext-link" href={source("e", b.slug)} target="_blank" rel="noreferrer">
                          GenRank ↗
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <footer className="hl-footer">
            <p>
              <strong>출처: GenRank.com</strong> · 측정 주 {bundle.period} ·{" "}
              <a href={source("c", key)} target="_blank" rel="noreferrer">
                보청기 카테고리 원문 ↗
              </a>
            </p>
          </footer>
        </div>
      </main>
    );
  } catch {
    return (
      <main className="hl-app">
        <div className="hl-top-bar" aria-hidden="true" />
        <div className="hl-shell">
          <section className="hl-notice-card" role="alert">
            <div className="hl-eyebrow">GenRank.com API 오류</div>
            <h1>보청기 카테고리 데이터를 불러오지 못했습니다.</h1>
            <div className="hl-cta-row" style={{ marginTop: 18 }}>
              <a className="hl-btn-primary" href={`/hearing/category/${key}`}>
                다시 시도
              </a>
            </div>
          </section>
        </div>
      </main>
    );
  }
}
