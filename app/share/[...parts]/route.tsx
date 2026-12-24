import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import {
  DEFAULT_PRESET_ID,
  VEHICLE_CATEGORIES,
  evaluateParking,
  formatFailureBadge,
  getPreset,
  lookupVehicleSpec,
  type VehicleCategoryKey,
} from "@/lib/tower";
import { loadHearingBundle } from "@/lib/hearing-data";

export const revalidate = 21600;

export async function GET(_: Request, { params }: { params: Promise<{ parts: string[] }> }) {
  const { parts } = await params;
  const font = await readFile(
    join(process.cwd(), "node_modules/pretendard/dist/web/static/woff/Pretendard-Bold.woff"),
  );

  // Bespoke warm clinical paper / audiogram OG image for "이렇게 들려요"
  if (parts[0] === "hearing") {
    let eyebrow = "이렇게 들려요  /  AI 추천 보청기 청각 체험";
    let title = "부모님 귀에는 내 목소리가 이렇게 들립니다";
    let foot = "노인성 고주파 난청 필터 · 출처: GenRank.com";
    let accent = "#0f766e";

    try {
      const kind = parts[1];
      const rawSlug = parts[2] ? decodeURIComponent(parts[2]) : "";
      const bundle = await loadHearingBundle();
      if (kind === "q" && rawSlug) {
        const q = bundle.audit.questions.find((item) => item.slug === rawSlug);
        if (q) {
          eyebrow = `질문별 AI 답변 실측  /  ${bundle.period}`;
          title = q.text;
          foot = `AI 답변 ${q.totals.totalAnswers}편 중 고주파 설명 ${q.totals.mentionsHighFreq}편 · 출처: GenRank.com`;
          accent = q.totals.mentionsHighFreq === 0 ? "#c2410c" : "#0f766e";
        }
      } else if (kind === "aid" && rawSlug) {
        const b = bundle.brands.find((item) => item.slug === rawSlug);
        if (b) {
          eyebrow = `보청기 브랜드 실측  /  ${bundle.period}`;
          title = `${b.name} · 4주 언급률 ${(b.overallRate * 100).toFixed(1)}%`;
          foot = `실제 AI 답변 원문 및 피팅·급여 확인 · 출처: GenRank.com`;
        }
      } else if (kind === "cat") {
        eyebrow = `보청기 상위 ${bundle.brands.length}종  /  ${bundle.period}`;
        title = `AI 답변 ${bundle.audit.totals.totalAnswers}편 중 고주파 설명 ${bundle.audit.totals.mentionsHighFreq}편`;
        foot = `건강보험 급여 최대 131만 원 확인 · 출처: GenRank.com`;
        accent = "#c2410c";
      } else {
        foot = `AI 답변 ${bundle.audit.totals.totalAnswers}편 중 고주파 설명 ${bundle.audit.totals.mentionsHighFreq}편 · 출처: GenRank.com`;
      }
    } catch {}

    const displayTitle = title.length > 42 ? title.slice(0, 40) + "…" : title;
    return new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            background: "#f9f6f0",
            color: "#1c1917",
            padding: "64px 78px",
            fontFamily: "Pretendard",
            flexDirection: "column",
            justifyContent: "space-between",
            borderTop: `16px solid ${accent}`,
          }}
        >
          <div style={{ display: "flex", fontSize: 30, color: accent }}>{eyebrow}</div>
          <div
            style={{
              display: "flex",
              fontSize: displayTitle.length > 26 ? 58 : 70,
              lineHeight: 1.24,
              letterSpacing: -2,
            }}
          >
            {displayTitle}
          </div>
          <div style={{ display: "flex", width: "100%", height: 3, background: "#cfc5b4" }} />
          <div style={{ display: "flex", fontSize: 27, color: "#57534e" }}>{foot}</div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        fonts: [{ name: "Pretendard", data: font, weight: 700 }],
      },
    );
  }

  let eyebrow = "타워 못 들어가요  /  기계식 주차장 진입 판정";
  let title = "AI가 추천한 도심차, 우리 건물 기계식 주차장에 들어갈까?";
  let foot = "주차장법 시행규칙 제16조의2 · 출처: GenRank.com";
  let accent = "#f59e0b";

  if (parts[0] === "tower" && parts[1] && Object.hasOwn(VEHICLE_CATEGORIES, parts[1])) {
    const label = VEHICLE_CATEGORIES[parts[1] as VehicleCategoryKey];
    eyebrow = `타워 못 들어가요  /  ${label} 상위 15종`;
    title = `AI가 추천한 ${label}, 기계식 주차장에 들어갈까?`;
  } else if (parts[0] === "car" && parts[1] && parts[2]) {
    const decoded = (() => {
      try {
        return decodeURIComponent(parts[2]);
      } catch {
        return parts[2];
      }
    })();
    const spec = lookupVehicleSpec(decoded);
    const preset = getPreset(DEFAULT_PRESET_ID);
    const ev = spec ? evaluateParking(spec, preset) : null;
    eyebrow = `차종 판정 리포트  /  ${preset.label}`;
    title = ev ? `${decoded} · ${formatFailureBadge(ev)}` : decoded;
    foot = spec
      ? `${spec.length}×${spec.width}×${spec.height}mm · ${spec.weight}kg · 출처: GenRank.com`
      : "출처: GenRank.com";
    accent = ev?.pass ? "#14b8a6" : "#ef4444";
  }

  const displayTitle = title.length > 42 ? title.slice(0, 40) + "…" : title;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: "#141a1d",
          color: "#f9fafb",
          padding: "64px 78px",
          fontFamily: "Pretendard",
          flexDirection: "column",
          justifyContent: "space-between",
          borderTop: `16px solid ${accent}`,
        }}
      >
        <div style={{ display: "flex", fontSize: 32, color: accent }}>{eyebrow}</div>
        <div
          style={{
            display: "flex",
            fontSize: displayTitle.length > 26 ? 60 : 72,
            lineHeight: 1.24,
            letterSpacing: -2,
          }}
        >
          {displayTitle}
        </div>
        <div
          style={{
            display: "flex",
            width: "100%",
            height: 6,
            background: "rgba(255,255,255,0.16)",
          }}
        />
        <div style={{ display: "flex", fontSize: 28, color: "#d1d5db" }}>{foot}</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [{ name: "Pretendard", data: font, weight: 700 }],
    },
  );
}
