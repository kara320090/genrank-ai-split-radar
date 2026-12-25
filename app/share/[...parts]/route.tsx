import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { loadHearingBundle } from "@/lib/hearing-data";

export const revalidate = 21600;

export async function GET(_: Request, { params }: { params: Promise<{ parts: string[] }> }) {
  const { parts } = await params;
  const font = await readFile(
    join(process.cwd(), "node_modules/pretendard/dist/web/static/woff/Pretendard-Bold.woff"),
  );

  let eyebrow = "이렇게 들려요  /  AI 추천 보청기 청각 체험";
  let title = "부모님 귀에는 내 목소리가 이렇게 들립니다";
  let foot = "노인성 고주파 난청 10초 받아쓰기 · 출처: GenRank.com";
  let accent = "#0f766e";

  try {
    const kind = parts[0] === "hearing" ? parts[1] : parts[0];
    const rawSlug =
      parts[0] === "hearing"
        ? parts[2]
          ? decodeURIComponent(parts[2])
          : ""
        : parts[1]
        ? decodeURIComponent(parts[1])
        : "";
    const bundle = await loadHearingBundle();
    const a4 = bundle.audit4w.totals;

    if (kind === "q" && rawSlug) {
      const q = bundle.audit.questions.find((item) => item.slug === rawSlug);
      if (q) {
        eyebrow = `질문별 AI 답변 실측  /  ${bundle.period}`;
        title = q.text;
        foot = `최신 답변 ${q.totals.totalAnswers}편 중 고주파 설명 ${q.totals.mentionsHighFreq}편 · 출처: GenRank.com`;
        accent = q.totals.mentionsHighFreq === 0 ? "#c2410c" : "#0f766e";
      }
    } else if (kind === "aid" && rawSlug) {
      const b = bundle.brands.find((item) => item.slug === rawSlug);
      if (b) {
        eyebrow = `보청기 브랜드 실측  /  ${bundle.period}`;
        title = `${b.name} · 4주 언급률 ${(b.overallRate * 100).toFixed(1)}%`;
        foot = "실제 AI 답변 원문 및 피팅·급여 확인 · 출처: GenRank.com";
      }
    } else if (kind === "cat") {
      eyebrow = `보청기 상위 ${bundle.brands.length}종  /  ${bundle.period}`;
      title = `4주 답변 ${a4.totalAnswers}편 중 고주파 설명 ${a4.mentionsHighFreq}편`;
      foot = "건강보험 급여 최대 131만 원 확인 · 출처: GenRank.com";
      accent = "#c2410c";
    } else {
      foot = `4주 답변 ${a4.totalAnswers}편 중 고주파 설명 ${a4.mentionsHighFreq}편 · 출처: GenRank.com`;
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
