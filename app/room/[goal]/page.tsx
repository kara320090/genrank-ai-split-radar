import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { evaluateDeskLight, getRoomGoal, ROOM_GOALS, type RoomGoalId } from "@/lib/light";
import { loadLightBundle } from "@/lib/light-data";
import { source } from "@/lib/site";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ goal: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { goal: goalParam } = await params;
  const g = ROOM_GOALS.find((x) => x.id === goalParam);
  if (!g) return { title: "목적별 조명 기준" };
  return {
    title: `${g.label} 책상 조명 기준 (${g.targetLux} lx)`,
    description: `${g.ksRef}. 방 배경 밝기 기준에 따라 GenRank AI 추천 조명이 통과하는지 비교합니다.`,
    alternates: { canonical: `/room/${g.id}` },
    openGraph: {
      title: `${g.label} 조명 기준 · 책상 불빛`,
      description: `${g.ksRef} · 3:1 눈부심 대비 한도`,
      images: [{ url: `/share/room/${g.id}`, width: 1200, height: 630 }],
    },
  };
}

export default async function RoomGoalPage({ params }: PageProps) {
  const { goal: goalParam } = await params;
  const valid = ROOM_GOALS.find((x) => x.id === goalParam);
  if (!valid) notFound();

  const goal = getRoomGoal(valid.id as RoomGoalId);
  const defaultRoomLux = goal.id === "sleep" ? 40 : 210;
  const defaultRoomK = goal.id === "sleep" ? 3000 : 6500;

  let bundle = null;
  try {
    bundle = await loadLightBundle();
  } catch {
    bundle = null;
  }

  return (
    <main className="dl-shell">
      <header className="dl-topbar">
        <div>
          <Link href="/" className="dl-brand">
            책상 불빛
          </Link>{" "}
          <span className="dl-brand-sub">· 목적별 기준</span>
        </div>
        <span className="dl-meta">{bundle ? `${bundle.weekStart} 측정 주` : "KS A 3011"}</span>
      </header>

      <div className="dl-hero-line">
        <h1 className="dl-title">{goal.label} 책상 기준</h1>
        <p className="dl-lead">
          {goal.ksRef} · 색온도 {goal.minKelvin}~{goal.maxKelvin}K · 책상:방 대비 3:1 이내
        </p>
      </div>

      <div className="dl-stack">
        <div className="dl-q-pills">
          {ROOM_GOALS.map((g) => (
            <Link
              key={g.id}
              href={`/room/${g.id}`}
              className="dl-q-pill"
              style={
                g.id === goal.id
                  ? { backgroundColor: "#1a1816", color: "#fffdf8", borderColor: "#1a1816" }
                  : undefined
              }
            >
              {g.label} ({g.targetLux} lx)
            </Link>
          ))}
        </div>

        {bundle && (
          <section className="dl-card">
            <h2 className="dl-section-title">
              일반 방 배경({defaultRoomLux} lx · 높이 40cm)에서 조명별 판정
            </h2>
            <div className="dl-detail-grid">
              {bundle.lamps.map((l) => {
                const ev = evaluateDeskLight({
                  roomLux: defaultRoomLux,
                  roomKelvin: defaultRoomK,
                  goalId: goal.id,
                  heightCm: 40,
                  lamp: l.spec,
                });
                const badge =
                  ev.verdict === "pass"
                    ? "dl-badge dl-badge-pass"
                    : ev.verdict === "glare"
                    ? "dl-badge dl-badge-glare"
                    : "dl-badge dl-badge-dim";
                return (
                  <article key={l.slug} className="dl-snippet-card">
                    <div className="dl-snippet-head">
                      <Link
                        href={`/lamp/${encodeURIComponent(l.slug)}?goal=${goal.id}&lux=${defaultRoomLux}&k=${defaultRoomK}&h=40`}
                      >
                        {l.name}
                      </Link>
                      <span className={badge}>{ev.verdictLabel}</span>
                    </div>
                    <p className="dl-snippet-body">
                      책상 약 <strong>{ev.totalLux} lx</strong> · 대비{" "}
                      <strong>{ev.contrastRatio}:1</strong> · {l.spec.formLabel}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <Link href="/" className="dl-btn dl-btn-primary">
          내 방 밝기 직접 재 보러 가기
        </Link>

        <footer className="dl-footer">
          출처:{" "}
          <a href={source("c", "products-home-lighting")} target="_blank" rel="noopener noreferrer">
            GenRank.com (조명)
          </a>{" "}
          · KS A 3011 기준
        </footer>
      </div>
    </main>
  );
}
