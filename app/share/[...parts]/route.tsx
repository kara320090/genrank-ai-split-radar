import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getRoomGoal } from "@/lib/light";

export const runtime = "nodejs";

let fontCache: ArrayBuffer | null = null;
async function getFont(): Promise<ArrayBuffer | null> {
  if (fontCache) return fontCache;
  try {
    const file = await readFile(
      path.join(process.cwd(), "node_modules", "pretendard", "dist", "web", "static", "woff", "Pretendard-Bold.woff"),
    );
    fontCache = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
    return fontCache;
  } catch {
    return null;
  }
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ parts: string[] }> },
) {
  const { parts } = await context.params;
  const kind = parts[0] ?? "home";
  const rawArg = parts[1] ? decodeURIComponent(parts[1]) : "";

  let kicker = "책상 불빛 · KS A 3011 조명 판정";
  let headline = "지금 이 책상, AI가 권한 스탠드 켜면 눈이 편할까?";
  let sub = "방 밝기 측정 · 3:1 눈부심 경고 · 재측정 일정 저장";

  if (kind === "lamp" && rawArg) {
    kicker = "책상 불빛 · 조명 상세 판정";
    headline = rawArg;
    sub = "방 배경 밝기별 책상 조도(lx)와 3:1 눈부심 대비 계산";
  } else if (kind === "q" && rawArg) {
    kicker = "책상 불빛 · 질문별 AI 응답 점검";
    headline = rawArg;
    sub = "KS A 3011 조도 기준과 3:1 눈부심 경고 누락 확인";
  } else if (kind === "room" && rawArg) {
    const g = getRoomGoal(rawArg);
    kicker = `책상 불빛 · ${g.label} 기준`;
    headline = `${g.label} 권장 ${g.targetLux} lx (${g.minKelvin}~${g.maxKelvin}K)`;
    sub = g.ksRef;
  }

  const fontData = await getFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#f7f4ed",
          color: "#1a1816",
          padding: "64px 72px",
          fontFamily: fontData ? "Pretendard" : "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div
            style={{
              fontSize: 26,
              color: "#b45309",
              fontWeight: 700,
            }}
          >
            {kicker}
          </div>
          <div
            style={{
              fontSize: 22,
              color: "#57534e",
              border: "2px solid #dfd7c8",
              padding: "6px 16px",
              borderRadius: 999,
            }}
          >
            출처: GenRank.com
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 60, lineHeight: 1.2, fontWeight: 700, letterSpacing: "-0.02em" }}>
            {headline}
          </div>
          <div style={{ fontSize: 30, color: "#57534e" }}>{sub}</div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "2px solid #dfd7c8",
            paddingTop: 24,
            fontSize: 24,
            color: "#57534e",
          }}
        >
          <span>KS A 3011 조도 · 3:1 대비 한도</span>
          <span>genrank-ai-split-radar.vercel.app</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: fontData ? [{ name: "Pretendard", data: fontData, weight: 700, style: "normal" }] : undefined,
    },
  );
}
