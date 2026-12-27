import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeskLampStage } from "@/components/DeskLampStage";
import {
  DEFAULT_GOAL_ID,
  evaluateDeskLight,
  getRoomGoal,
  ROOM_PRESETS,
  type RoomGoalId,
} from "@/lib/light";
import { loadLampDetail } from "@/lib/light-data";
import { source } from "@/lib/site";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ goal?: string; lux?: string; k?: string; h?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  try {
    const detail = await loadLampDetail(decoded);
    if (!detail) return { title: "조명을 찾을 수 없습니다" };
    const { lamp, bundle } = detail;
    const rankTxt = lamp.rank ? `조명 ${lamp.rank}위` : "공부용 스탠드 질문 언급";
    const title = `${lamp.name} 책상 조도·눈부심 판정`;
    const description = `${lamp.name}(${rankTxt})의 40cm 기준 ${lamp.spec.luxAt40cm} lx·${lamp.spec.kelvin}K 사양으로 KS A 3011 책상 조도와 3:1 대비를 확인합니다. ${bundle.weekStart} 측정 주.`;
    return {
      title,
      description,
      alternates: { canonical: `/lamp/${encodeURIComponent(lamp.slug)}` },
      openGraph: {
        title: `${lamp.name} · 책상 불빛 판정`,
        description,
        images: [{ url: `/share/lamp/${encodeURIComponent(lamp.slug)}`, width: 1200, height: 630 }],
      },
    };
  } catch {
    return { title: `${decoded} · 책상 불빛` };
  }
}

export default async function LampDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const detail = await loadLampDetail(slug);
  if (!detail) notFound();

  const { lamp, bundle, overview } = detail;
  const goal = getRoomGoal((sp.goal as RoomGoalId) || DEFAULT_GOAL_ID);
  const roomLux = Math.max(20, Math.min(800, Number(sp.lux) || 210));
  const roomKelvin = Math.max(2200, Math.min(7500, Number(sp.k) || 6500));
  const heightCm = Math.max(30, Math.min(60, Number(sp.h) || 40));

  const ev = evaluateDeskLight({
    roomLux,
    roomKelvin,
    goalId: goal.id,
    heightCm,
    lamp: lamp.spec,
  });

  const badgeClass =
    ev.verdict === "pass"
      ? "dl-badge dl-badge-pass"
      : ev.verdict === "glare"
      ? "dl-badge dl-badge-glare"
      : "dl-badge dl-badge-dim";

  const pdfHref = `/sheets/lamp/${encodeURIComponent(lamp.slug)}?goal=${goal.id}&lux=${roomLux}&k=${roomKelvin}&h=${heightCm}`;

  return (
    <main className="dl-shell">
      <header className="dl-topbar">
        <div>
          <Link href="/" className="dl-brand">
            책상 불빛
          </Link>{" "}
          <span className="dl-brand-sub">· 조명 상세 판정</span>
        </div>
        <span className="dl-meta">{bundle.periodText}</span>
      </header>

      <div className="dl-hero-line">
        <h1 className="dl-title">{lamp.name}</h1>
        <p className="dl-lead">
          {lamp.spec.formLabel} ·{" "}
          {lamp.rank ? `GenRank 조명 ${lamp.rank}위` : "공부용 스탠드 질문 실제 언급"} · 40cm 기준{" "}
          {lamp.spec.luxAt40cm} lx / {lamp.spec.kelvin}K
        </p>
      </div>

      <div className="dl-stack">
        <section className="dl-verdict" data-state={ev.verdict}>
          <div className="dl-verdict-row">
            <span className={badgeClass}>{ev.verdictLabel}</span>
            <span className="dl-meta">
              {goal.label} · 방 {roomLux} lx · 높이 {heightCm} cm
            </span>
          </div>
          <h2 className="dl-verdict-headline">{ev.headline}</h2>
          <p className="dl-verdict-tip">{ev.actionTip}</p>
          <div className="dl-inline-links">
            <a href={source("e", lamp.slug)} target="_blank" rel="noopener noreferrer">
              GenRank 브랜드 원문 ↗
            </a>
            <a href={source("c", bundle.categoryKey)} target="_blank" rel="noopener noreferrer">
              조명 카테고리 원문 ↗
            </a>
            <Link href={pdfHref}>1장 점검표 (PDF)</Link>
          </div>
        </section>

        <DeskLampStage evaluation={ev} lampName={lamp.name} />

        <section className="dl-card">
          <h2 className="dl-section-title">방 밝기별 눈부심·조도 시뮬레이션 ({heightCm} cm 고정)</h2>
          <div className="dl-detail-grid">
            {ROOM_PRESETS.map((preset) => {
              const pEv = evaluateDeskLight({
                roomLux: preset.lux,
                roomKelvin: preset.kelvin,
                goalId: goal.id,
                heightCm,
                lamp: lamp.spec,
              });
              const pBadge =
                pEv.verdict === "pass"
                  ? "dl-badge dl-badge-pass"
                  : pEv.verdict === "glare"
                  ? "dl-badge dl-badge-glare"
                  : "dl-badge dl-badge-dim";
              return (
                <div key={preset.id} className="dl-snippet-card">
                  <div className="dl-snippet-head">
                    <span>{preset.label}</span>
                    <span className={pBadge}>{pEv.verdictLabel}</span>
                  </div>
                  <p className="dl-snippet-body">
                    방 {preset.lux} lx → 책상 약 <strong>{pEv.totalLux} lx</strong> · 대비{" "}
                    <strong>{pEv.contrastRatio}:1</strong>
                    <br />
                    <span className="dl-note">{pEv.actionTip}</span>
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="dl-card">
          <h2 className="dl-section-title">광학 참고 사양</h2>
          <p className="dl-note" style={{ marginBottom: 8 }}>
            40cm 조도 {lamp.spec.luxAt40cm} lx · 색온도 범위 {lamp.spec.kelvinRange[0]}~
            {lamp.spec.kelvinRange[1]}K · 배광 폭 {lamp.spec.beamWidthCm} cm · CRI {lamp.spec.cri} ·
            조광 {lamp.spec.dimmable ? "가능" : "고정"} · 눈부심 차광{" "}
            {lamp.spec.glareShield ? "있음" : "일반"}
          </p>
          <p className="dl-snippet-body">{lamp.spec.specNote}</p>
        </section>

        {overview && overview.questions.length > 0 && (
          <section className="dl-card">
            <h2 className="dl-section-title">
              GenRank에서 이 조명이 언급된 질문 ({overview.questions.length}개)
            </h2>
            <div className="dl-q-pills">
              {overview.questions.slice(0, 8).map((q) => (
                <Link
                  key={q.slug}
                  href={`/question/${encodeURIComponent(q.slug)}`}
                  className="dl-q-pill"
                >
                  {q.text}
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="dl-actions-primary">
          <Link href="/" className="dl-btn dl-btn-primary">
            내 방 밝기로 다시 판정하기
          </Link>
          <a href={source("e", lamp.slug)} target="_blank" rel="noopener noreferrer" className="dl-btn">
            GenRank.com에서 전체 기록 보기 ↗
          </a>
        </div>

        <footer className="dl-footer">
          출처:{" "}
          <a href={source("e", lamp.slug)} target="_blank" rel="noopener noreferrer">
            GenRank.com · {lamp.name}
          </a>{" "}
          · {bundle.periodText}
        </footer>
      </div>
    </main>
  );
}
