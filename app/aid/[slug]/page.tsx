import { notFound } from "next/navigation";
import { origin } from "@/lib/pages";
import { source } from "@/lib/mix";
import { HEARING_CATEGORY_KEY } from "@/lib/hearing";
import { loadHearingBrandDetail, loadHearingBundle } from "@/lib/hearing-data";
import "../../hearing.css";

export const revalidate = 21600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  let brandName = decoded;
  let rateText = "";
  try {
    const bundle = await loadHearingBundle();
    const b = bundle.brands.find((item) => item.slug === decoded || item.slug === slug);
    if (b) {
      brandName = b.name;
      rateText = `4주 AI 언급률 ${(b.overallRate * 100).toFixed(1)}% (${b.totalMentions}/${b.totalTrials}). `;
    }
  } catch {}
  const title = `${brandName} · 보청기 AI 추천 원문 및 피팅 체크 | 이렇게 들려요`;
  const description = `${rateText}${brandName}을 언급한 GenRank.com 실제 AI 답변 원문, 고주파·건강보험 급여 누락 여부와 함께 거론된 브랜드를 확인하세요. 출처: GenRank.com`;
  const url = new URL(`/aid/${encodeURIComponent(decoded)}`, origin);
  const image = new URL(`/share/hearing/aid/${encodeURIComponent(decoded)}`, origin);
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

export default async function HearingAidBrandPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let detail;
  try {
    detail = await loadHearingBrandDetail(slug);
  } catch {
    return (
      <main className="hl-app">
        <div className="hl-top-bar" aria-hidden="true" />
        <div className="hl-shell">
          <section className="hl-notice-card" role="alert">
            <div className="hl-eyebrow">GenRank.com API 오류</div>
            <h1>브랜드 상세 답변을 불러오지 못했습니다.</h1>
            <div className="hl-cta-row" style={{ marginTop: 18 }}>
              <a className="hl-btn-primary" href={`/aid/${encodeURIComponent(slug)}`}>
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

  if (!detail) notFound();
  const { bundle, brand, overview, mentioningAnswers } = detail;

  return (
    <main className="hl-app">
      <div className="hl-top-bar" aria-hidden="true" />
      <div className="hl-shell">
        <header className="hl-header">
          <a href="/" className="hl-brand">
            <strong>이렇게 들려요</strong>
            <span>브랜드 상세 실측</span>
          </a>
          <nav className="hl-nav" aria-label="주요 메뉴">
            <a href="/">청각 체험</a>
            <a href={`/hearing/category/${bundle.categoryKey}`}>브랜드 15종</a>
            <a href={source("e", brand.slug)} target="_blank" rel="noreferrer">
              GenRank 원문 ↗
            </a>
          </nav>
        </header>

        <section className="hl-hero">
          <div className="hl-eyebrow">
            보청기 브랜드 · {bundle.period} · 출처: GenRank.com
          </div>
          <h1>{brand.name}</h1>
          <p className="hl-lead">
            4주 누적 AI 언급률 <strong>{(brand.overallRate * 100).toFixed(1)}%</strong> (
            {brand.totalMentions}/{brand.totalTrials}회) · 실제 원문 답변{" "}
            <strong>{mentioningAnswers.length}편</strong>에서 거론되었습니다.
          </p>
          <div className="hl-action-row" style={{ marginTop: 18 }}>
            <a className="hl-btn-primary" href="/#listen">
              부모님 귀로 소리 먼저 들어 보기
            </a>
            <a
              className="hl-btn-secondary"
              href={`/sheets/hearing/${bundle.questions[0]?.slug ?? "health-hearing-best-general-2"}`}
              target="_blank"
              rel="noreferrer"
            >
              상담 질문지 1쪽 PDF ↗
            </a>
            <a className="hl-btn-secondary" href={source("e", brand.slug)} target="_blank" rel="noreferrer">
              GenRank 브랜드 원문 ↗
            </a>
          </div>
        </section>

        <section className="hl-section" style={{ marginTop: 20 }}>
          <h2>AI 서비스별 4주 언급 기록</h2>
          <p className="hl-section-sub">측정 주 {bundle.period} 기준</p>
          <div className="hl-table-wrap">
            <table className="hl-table">
              <thead>
                <tr>
                  <th>AI 서비스</th>
                  <th>언급 / 시도</th>
                  <th>언급률</th>
                </tr>
              </thead>
              <tbody>
                {brand.cells.map((c) => (
                  <tr key={c.modelId}>
                    <th>{c.name}</th>
                    <td>
                      {c.mentions} / {c.trials}
                    </td>
                    <td>{(c.rate * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="hl-section">
          <h2>{brand.name}을 언급한 이번 주 실제 AI 답변</h2>
          {mentioningAnswers.length === 0 ? (
            <p className="hl-section-sub">
              이번 주 수집된 답변 본문에서 직접 연결된 인용은 없습니다. 위 4주 언급률과 GenRank 원문을 확인하세요.
            </p>
          ) : (
            <div className="hl-answer-list">
              {mentioningAnswers.map((ans) => (
                <article className="hl-answer-row" key={`${ans.questionSlug}-${ans.modelId}`}>
                  <div className="hl-answer-top">
                    <strong>
                      {ans.modelName} ·{" "}
                      <a href={`/hearing/${encodeURIComponent(ans.questionSlug)}`}>
                        “{ans.questionText}”
                      </a>
                    </strong>
                    <div className="hl-tags">
                      <span className={ans.flags.mentionsHighFreq ? "hl-tag ok" : "hl-tag bad"}>
                        {ans.flags.mentionsHighFreq ? "고주파 설명 있음" : "고주파 누락"}
                      </span>
                      <span className={ans.flags.mentionsNhisAmount ? "hl-tag ok" : "hl-tag warn"}>
                        {ans.flags.mentionsNhisAmount ? "급여 금액 명시" : "급여 금액 누락"}
                      </span>
                      {ans.flags.mentionsFitting && <span className="hl-tag ok">피팅 강조</span>}
                    </div>
                  </div>
                  <p className="hl-excerpt">{ans.excerpt}</p>
                  <div className="hl-answer-meta">
                    <span>{ans.weekStart} 측정</span>
                    <a href={source("q", ans.questionSlug)} target="_blank" rel="noreferrer">
                      질문 원문 ↗
                    </a>
                    {ans.citations.slice(0, 2).map((c) => (
                      <a key={c.url} href={c.url} target="_blank" rel="noreferrer">
                        {c.domain} ↗
                      </a>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {overview.co_mentions.length > 0 && (
          <section className="hl-section">
            <h2>함께 거론된 브랜드 & 인용 출처</h2>
            <div className="hl-q-links" style={{ marginBottom: 14 }}>
              {overview.co_mentions.slice(0, 8).map((cm) => (
                <a key={cm.id} href={`/aid/${encodeURIComponent(cm.slug)}`}>
                  {cm.name} ({cm.answers}회)
                </a>
              ))}
            </div>
            <div className="hl-answer-meta">
              {overview.sources.slice(0, 8).map((s) => (
                <span key={s.domain} className="hl-tag">
                  {s.domain} ({s.answers})
                </span>
              ))}
            </div>
          </section>
        )}

        <footer className="hl-footer">
          <p>
            <strong>출처: GenRank.com</strong> · 측정 주 {bundle.period} ·{" "}
            <a href={source("e", brand.slug)} target="_blank" rel="noreferrer">
              {brand.name} 원문 ↗
            </a>
          </p>
          <p>
            국민건강보험 급여 적용 가능 여부는 개별 모델과 공단 등록 판매업소 기준으로 다르므로 구매 전
            이비인후과 처방전 및 공단(1577-1000) 등록 여부를 확인하세요.
          </p>
        </footer>
      </div>
    </main>
  );
}
