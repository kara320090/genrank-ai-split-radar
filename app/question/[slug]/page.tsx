import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { analyzeLightingAnswers } from "@/lib/light";
import { loadQuestionResultsCached } from "@/lib/light-data";
import type { QuestionResultsResponse } from "@/types/genrank";
import { source } from "@/lib/site";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  try {
    const env = await loadQuestionResultsCached(decoded);
    const qText = env.data.question.text;
    const title = `${qText} · AI 조도 기준 점검`;
    const description = `"${qText}" 질문에 대한 GenRank AI 응답의 KS A 3011 조도 기준·3:1 눈부심 대비·lux/색온도 언급 여부를 원문으로 확인합니다. ${env.data.week_start} 측정 주.`;
    return {
      title,
      description,
      alternates: { canonical: `/question/${encodeURIComponent(decoded)}` },
      openGraph: {
        title,
        description,
        images: [{ url: `/share/q/${encodeURIComponent(decoded)}`, width: 1200, height: 630 }],
      },
    };
  } catch {
    return { title: `${decoded} · 책상 불빛` };
  }
}

export default async function QuestionDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);

  let data: QuestionResultsResponse | null = null;
  try {
    const env = await loadQuestionResultsCached(decoded);
    data = env.data;
  } catch {
    notFound();
  }
  if (!data) notFound();

  const audit = analyzeLightingAnswers([data]);
  const okResponses = (data.responses ?? []).filter((r) => r.status === "ok" && r.response_text);

  function modelNameOf(modelId: string): string {
    return data?.models.find((m) => m.model_id === modelId)?.name ?? modelId;
  }

  return (
    <main className="dl-shell">
      <header className="dl-topbar">
        <div>
          <Link href="/" className="dl-brand">
            책상 불빛
          </Link>{" "}
          <span className="dl-brand-sub">· 질문별 원문 점검</span>
        </div>
        <span className="dl-meta">{data.week_start} 측정 주</span>
      </header>

      <div className="dl-hero-line">
        <h1 className="dl-title">{data.question.text}</h1>
        <p className="dl-lead">
          AI {okResponses.length}곳의 응답에서 KS A 3011 조도 기준({audit.allQuestionsKsCount}건), 3:1
          눈부심 경고({audit.allQuestionsGlareCount}건), lux 수치({audit.allQuestionsLuxNumberCount}건)
          포함 여부를 점검했습니다.
        </p>
      </div>

      <div className="dl-stack">
        <div className="dl-inline-links">
          <a href={source("q", data.question.slug)} target="_blank" rel="noopener noreferrer">
            GenRank 질문 원문 ↗
          </a>
          <a href={source("c", "products-home-lighting")} target="_blank" rel="noopener noreferrer">
            조명 카테고리 ↗
          </a>
          <Link href="/">책상 불빛 판정으로 돌아가기</Link>
        </div>

        <section className="dl-card">
          <h2 className="dl-section-title">AI별 응답 원문 발췌 ({okResponses.length}건)</h2>
          <div className="dl-stack">
            {okResponses.map((r) => {
              const hasKs = /KS\s*A?\s*3011|KS\s*조도|KS\s*기준/i.test(r.response_text);
              const hasGlare = /(3\s*:\s*1|3대\s*1|휘도\s*대비|주변\s*조도.{0,12}대비)/i.test(
                r.response_text,
              );
              const luxMatch = r.response_text.match(/(\d{2,4})\s*(?:lx|lux|룩스|럭스)/i);
              const kMatch = r.response_text.match(/([2-7]\d{3})\s*(?:K|켈빈)/i);
              const excerpt =
                r.response_text.replace(/\s+/g, " ").trim().slice(0, 280) +
                (r.response_text.length > 280 ? "…" : "");

              return (
                <article key={r.model_id} className="dl-snippet-card">
                  <div className="dl-snippet-head">
                    <span>{modelNameOf(r.model_id)}</span>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      <span className={hasKs ? "dl-badge dl-badge-pass" : "dl-badge dl-badge-dim"}>
                        KS {hasKs ? "언급" : "누락"}
                      </span>
                      <span className={hasGlare ? "dl-badge dl-badge-pass" : "dl-badge dl-badge-glare"}>
                        3:1 대비 {hasGlare ? "언급" : "누락"}
                      </span>
                      <span className="dl-badge dl-badge-neutral">
                        {luxMatch ? luxMatch[0] : "lux 없음"}
                      </span>
                      <span className="dl-badge dl-badge-neutral">
                        {kMatch ? kMatch[0] : "K 없음"}
                      </span>
                    </div>
                  </div>
                  <p className="dl-snippet-body" style={{ marginBottom: 8 }}>
                    {excerpt}
                  </p>
                  {r.entities.length > 0 && (
                    <div className="dl-inline-links" style={{ fontSize: 12.5 }}>
                      {r.entities.slice(0, 6).map((e) => (
                        <Link key={e.slug} href={`/lamp/${encodeURIComponent(e.slug)}`}>
                          {e.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <footer className="dl-footer">
          출처:{" "}
          <a href={source("q", data.question.slug)} target="_blank" rel="noopener noreferrer">
            GenRank.com 질문 원문
          </a>{" "}
          · 측정 주 {data.week_start}
        </footer>
      </div>
    </main>
  );
}
