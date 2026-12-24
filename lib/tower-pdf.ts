import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont } from "pdf-lib";
import {
  AXIS_META,
  formatFailureBadge,
  type AxisKey,
  type ParkingEvaluation,
  type TowerPreset,
  type VehicleSpec,
} from "./tower";

const A4_W = 595.28;
const A4_H = 841.89;
const M = 38;
const CW = A4_W - M * 2;

const ASPHALT = rgb(0.078, 0.102, 0.114);
const AMBER = rgb(0.85, 0.467, 0.024);
const RED = rgb(0.725, 0.11, 0.11);
const TEAL = rgb(0.059, 0.463, 0.431);
const MUTED = rgb(0.32, 0.35, 0.38);
const LINE = rgb(0.78, 0.80, 0.82);
const STRIPE = rgb(0.955, 0.96, 0.96);
const WHITE = rgb(1, 1, 1);

let regularBytes: Uint8Array | null = null;
let boldBytes: Uint8Array | null = null;

async function loadFonts() {
  if (!regularBytes || !boldBytes) {
    const dir = join(
      process.cwd(),
      "node_modules/pretendard/dist/public/static/alternative",
    );
    const [reg, bld] = await Promise.all([
      readFile(join(dir, "Pretendard-Regular.ttf")),
      readFile(join(dir, "Pretendard-Bold.ttf")),
    ]);
    regularBytes = new Uint8Array(reg);
    boldBytes = new Uint8Array(bld);
  }
  return { regularBytes, boldBytes };
}

function fitText(text: string, font: PDFFont, size: number, maxWidth: number): string {
  if (font.widthOfTextAtSize(text, size) <= maxWidth) return text;
  let out = "";
  for (const ch of text) {
    if (font.widthOfTextAtSize(out + ch + "…", size) > maxWidth) break;
    out += ch;
  }
  return out + "…";
}

export async function buildTowerPdf(opts: {
  carName: string;
  categoryLabel: string;
  overallRatePct: string;
  period: string;
  preset: TowerPreset;
  spec: VehicleSpec;
  evaluation: ParkingEvaluation;
}): Promise<Uint8Array> {
  const { carName, categoryLabel, overallRatePct, period, preset, spec, evaluation } = opts;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const { regularBytes: reg, boldBytes: bld } = await loadFonts();
  const [regular, bold] = await Promise.all([
    doc.embedFont(reg, { subset: false }),
    doc.embedFont(bld, { subset: false }),
  ]);

  doc.setTitle(`${carName} · 기계식 주차장 진입 판정 카드`);
  doc.setAuthor("타워 못 들어가요 (GenRank.com API v2)");

  const page = doc.addPage([A4_W, A4_H]);
  const accent = evaluation.pass ? TEAL : RED;

  // Header band
  page.drawRectangle({ x: 0, y: A4_H - 118, width: A4_W, height: 118, color: ASPHALT });
  page.drawRectangle({ x: 0, y: A4_H - 124, width: A4_W, height: 6, color: AMBER });

  page.drawText("타워 못 들어가요  |  기계식 주차장 진입 판정·제원 확인 카드", {
    x: M,
    y: A4_H - 42,
    size: 10.5,
    font: bold,
    color: rgb(0.984, 0.749, 0.141),
  });
  page.drawText(fitText(carName, bold, 26, CW - 180), {
    x: M,
    y: A4_H - 78,
    size: 26,
    font: bold,
    color: WHITE,
  });
  page.drawText(
    `${categoryLabel} · GenRank AI 언급률 ${overallRatePct}% · ${period}`,
    { x: M, y: A4_H - 102, size: 9.5, font: regular, color: rgb(0.84, 0.86, 0.88) },
  );

  // Verdict badge
  const badgeText = formatFailureBadge(evaluation);
  const badgeW = Math.max(138, bold.widthOfTextAtSize(badgeText, 12) + 28);
  page.drawRectangle({
    x: A4_W - M - badgeW,
    y: A4_H - 86,
    width: badgeW,
    height: 36,
    color: accent,
  });
  const bw = bold.widthOfTextAtSize(badgeText, 12);
  page.drawText(badgeText, {
    x: A4_W - M - badgeW + (badgeW - bw) / 2,
    y: A4_H - 72,
    size: 12,
    font: bold,
    color: WHITE,
  });

  // Spec & legal summary
  let y = A4_H - 158;
  page.drawText(`기준 규격: ${preset.label} (${preset.legal})`, {
    x: M,
    y,
    size: 12,
    font: bold,
    color: ASPHALT,
  });
  y -= 18;
  page.drawText(`차량 트림: ${evaluation.trimLabel} · 출처: ${spec.source}`, {
    x: M,
    y,
    size: 10,
    font: regular,
    color: MUTED,
  });

  // 4-axis comparison table
  y -= 28;
  const colX = [M, M + 120, M + 250, M + 380];
  const headerH = 28;
  const rowH = 34;

  page.drawRectangle({ x: M, y: y - headerH, width: CW, height: headerH, color: ASPHALT });
  ["측정 항목", "차량 제원", "주차장 법정 한계", "여유 / 초과 판정"].forEach((t, i) => {
    page.drawText(t, { x: colX[i] + 10, y: y - 18, size: 10, font: bold, color: WHITE });
  });
  y -= headerH;

  (["length", "width", "height", "weight"] as AxisKey[]).forEach((axis, idx) => {
    const meta = AXIS_META[axis];
    const actual = evaluation.effective[axis];
    const lim = preset[axis];
    const diff = evaluation.margins[axis];
    const bad = diff < 0;
    const ry = y - rowH;

    page.drawRectangle({
      x: M,
      y: ry,
      width: CW,
      height: rowH,
      color: bad ? rgb(0.996, 0.949, 0.949) : idx % 2 === 1 ? STRIPE : WHITE,
      borderColor: LINE,
      borderWidth: 0.7,
    });
    page.drawText(meta.label, { x: colX[0] + 10, y: ry + 13, size: 11, font: bold, color: ASPHALT });
    page.drawText(`${actual.toLocaleString("ko-KR")} ${meta.unit}`, {
      x: colX[1] + 10,
      y: ry + 13,
      size: 11,
      font: bold,
      color: bad ? RED : ASPHALT,
    });
    page.drawText(`${lim.toLocaleString("ko-KR")} ${meta.unit}`, {
      x: colX[2] + 10,
      y: ry + 13,
      size: 11,
      font: regular,
      color: MUTED,
    });
    page.drawText(
      bad
        ? `+${Math.abs(diff).toLocaleString("ko-KR")}${meta.unit} 초과 (불가)`
        : `여유 ${diff.toLocaleString("ko-KR")}${meta.unit} (통과)`,
      {
        x: colX[3] + 10,
        y: ry + 13,
        size: 10.5,
        font: bold,
        color: bad ? RED : TEAL,
      },
    );
    y = ry;
  });

  // Management office checklist box
  y -= 36;
  page.drawText("관리실 · 전시장 현장 확인 체크리스트", {
    x: M,
    y,
    size: 12.5,
    font: bold,
    color: ASPHALT,
  });
  y -= 18;
  const checks = [
    "□  실제 타워 입구 표지판의 전장·전폭·전고·중량 수치와 위 기준이 같은지 확인",
    "□  사이드미러 자동 접힘 여부 및 루프랙·캐리어 등 추가 장착 옵션 확인",
    "□  전기차의 경우 롱레인지·AWD 트림 공차중량 증가분(약 +100~150kg) 확인",
    "□  지상/기계식 내 노후 타워 안전 허용 오차(전고·전폭 10~20mm 여유) 확인",
  ];
  const boxH = 122;
  page.drawRectangle({
    x: M,
    y: y - boxH,
    width: CW,
    height: boxH,
    color: STRIPE,
    borderColor: LINE,
    borderWidth: 0.8,
  });
  let cy = y - 24;
  for (const line of checks) {
    page.drawText(line, { x: M + 14, y: cy, size: 10, font: regular, color: ASPHALT });
    cy -= 25;
  }

  // Notes
  y -= boxH + 34;
  page.drawText("안내 및 근거 출처", { x: M, y, size: 11.5, font: bold, color: ASPHALT });
  y -= 18;
  const notes = [
    `· 추천 데이터 출처: GenRank.com API v2 (${period})`,
    "· 법령 기준: 국토교통부 주차장법 시행규칙 제16조의2 (기계식주차장의 규모 및 구조기준)",
    `· 차량 제원: ${spec.source} (선택 옵션 및 실측 타워 상태에 따라 실제 진입 여부는 달라질 수 있습니다.)`,
  ];
  for (const n of notes) {
    page.drawText(fitText(n, regular, 9.5, CW), { x: M, y, size: 9.5, font: regular, color: MUTED });
    y -= 16;
  }

  // Footer
  page.drawLine({ start: { x: M, y: 54 }, end: { x: A4_W - M, y: 54 }, thickness: 0.8, color: LINE });
  page.drawText("출처: GenRank.com · 타워 못 들어가요 (기계식 주차장 진입 판정)", {
    x: M,
    y: 36,
    size: 8.5,
    font: bold,
    color: MUTED,
  });
  const tag = "1 / 1 · 확인 카드";
  const tw = regular.widthOfTextAtSize(tag, 8.5);
  page.drawText(tag, { x: A4_W - M - tw, y: 36, size: 8.5, font: regular, color: MUTED });

  return doc.save();
}
