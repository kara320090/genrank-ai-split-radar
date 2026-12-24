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

export const revalidate = 21600;

export async function GET(_: Request, { params }: { params: Promise<{ parts: string[] }> }) {
  const { parts } = await params;
  const font = await readFile(
    join(process.cwd(), "node_modules/pretendard/dist/web/static/woff/Pretendard-Bold.woff"),
  );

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
