import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";
import type { DeskLightEvaluation } from "@/lib/light";

const FONT_DIR = path.join(
  process.cwd(),
  "node_modules",
  "pretendard",
  "dist",
  "public",
  "static",
  "alternative",
);

async function loadFonts() {
  const [regular, bold] = await Promise.all([
    readFile(path.join(FONT_DIR, "Pretendard-Regular.ttf")),
    readFile(path.join(FONT_DIR, "Pretendard-Bold.ttf")),
  ]);
  return { regular, bold };
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = (cur + " " + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export async function generateDeskLightPdf(input: {
  lampName: string;
  lampSlug: string;
  rank: number | null;
  periodText: string;
  weekStart: string;
  evaluation: DeskLightEvaluation;
  deskLampKsCount: number;
  deskLampAnswers: number;
  deskLampGlareCount: number;
  genRankUrl: string;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const { regular, bold } = await loadFonts();

  // MUST use subset: false so Korean + Latin + symbols never drop glyphs
  const fontRegular = await doc.embedFont(regular, { subset: false });
  const fontBold = await doc.embedFont(bold, { subset: false });

  const page = doc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  const paper = rgb(0.969, 0.957, 0.929); // #f7f4ed
  const card = rgb(1, 0.992, 0.973); // #fffdf8
  const ink = rgb(0.102, 0.094, 0.086); // #1a1816
  const muted = rgb(0.341, 0.325, 0.306); // #57534e
  const line = rgb(0.875, 0.843, 0.784); // #dfd7c8
  const amber = rgb(0.706, 0.325, 0.035); // #b45309
  const teal = rgb(0.059, 0.463, 0.431); // #0f766e
  const brick = rgb(0.725, 0.11, 0.11); // #b91c1c

  page.drawRectangle({ x: 0, y: 0, width, height, color: paper });

  const mx = 44;
  let y = height - 48;

  // Header
  page.drawText("책상 불빛 · 1장 조명 점검표", {
    x: mx,
    y,
    size: 11,
    font: fontBold,
    color: amber,
  });
  page.drawText(`측정 주: ${input.weekStart}`, {
    x: width - mx - 135,
    y,
    size: 10,
    font: fontRegular,
    color: muted,
  });

  y -= 34;
  page.drawText(input.lampName, { x: mx, y, size: 22, font: fontBold, color: ink });

  y -= 20;
  const subParts = [
    input.evaluation.lamp.formLabel,
    input.rank ? `GenRank 조명 ${input.rank}위` : "책상 스탠드 질문 언급",
    input.periodText,
  ];
  page.drawText(subParts.join("  ·  "), { x: mx, y, size: 10.5, font: fontRegular, color: muted });

  y -= 18;
  page.drawLine({ start: { x: mx, y }, end: { x: width - mx, y }, thickness: 1, color: line });

  // Verdict card
  const ev = input.evaluation;
  const verdictColor =
    ev.verdict === "pass" ? teal : ev.verdict === "glare" ? amber : brick;

  y -= 104;
  page.drawRectangle({
    x: mx,
    y,
    width: width - mx * 2,
    height: 86,
    color: card,
    borderColor: verdictColor,
    borderWidth: 1.5,
  });
  page.drawText(`판정: ${ev.verdictLabel}  (${ev.goal.label})`, {
    x: mx + 18,
    y: y + 58,
    size: 13,
    font: fontBold,
    color: verdictColor,
  });
  const headLines = wrapText(ev.headline, 44);
  headLines.slice(0, 2).forEach((ln, i) => {
    page.drawText(ln, {
      x: mx + 18,
      y: y + 36 - i * 16,
      size: 11.5,
      font: fontBold,
      color: ink,
    });
  });

  // Measurements grid (clean 2x2)
  y -= 24;
  page.drawText("측정·계산 수치 (KS A 3011 기준)", { x: mx, y, size: 12, font: fontBold, color: ink });

  const stats = [
    ["예상 책상 조도", `${ev.totalLux} lx`, `권장 ${ev.goal.minLux}~${ev.goal.maxLux} lx`],
    ["책상 : 방 대비", `${ev.contrastRatio} : 1`, "KS 눈부심 한도 3 : 1"],
    ["방 배경 조도", `${ev.roomLux} lx`, `권장 배경 최소 ${ev.recommendedRoomLux} lx`],
    ["스탠드 높이 · 색온도", `${ev.heightCm} cm · ${ev.effectiveKelvin}K`, `권장 ${ev.goal.minKelvin}~${ev.goal.maxKelvin}K`],
  ];

  const colW = (width - mx * 2 - 12) / 2;
  stats.forEach((st, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = mx + col * (colW + 12);
    const sy = y - 18 - row * 68 - 54;
    page.drawRectangle({
      x: sx,
      y: sy,
      width: colW,
      height: 54,
      color: card,
      borderColor: line,
      borderWidth: 0.75,
    });
    page.drawText(st[0], { x: sx + 12, y: sy + 36, size: 9, font: fontRegular, color: muted });
    page.drawText(st[1], { x: sx + 12, y: sy + 18, size: 15, font: fontBold, color: ink });
    page.drawText(st[2], { x: sx + 12, y: sy + 6, size: 8.5, font: fontRegular, color: muted });
  });

  y -= 168;
  page.drawText("지금 바로 할 일", { x: mx, y, size: 12, font: fontBold, color: ink });
  y -= 20;
  for (const ln of wrapText(ev.reason, 48)) {
    page.drawText(ln, { x: mx, y, size: 10, font: fontRegular, color: muted });
    y -= 15;
  }
  y -= 6;
  for (const ln of wrapText(`권장 조치: ${ev.actionTip}`, 48)) {
    page.drawText(ln, { x: mx, y, size: 10.5, font: fontBold, color: ink });
    y -= 16;
  }

  // Lamp optical profile
  y -= 16;
  page.drawLine({ start: { x: mx, y }, end: { x: width - mx, y }, thickness: 1, color: line });
  y -= 22;
  page.drawText("조명 광학 참고 사양", { x: mx, y, size: 12, font: fontBold, color: ink });
  y -= 18;
  const specLine = `40cm 기준 ${ev.lamp.luxAt40cm} lx  ·  색온도 ${ev.lamp.kelvinRange[0]}~${ev.lamp.kelvinRange[1]}K  ·  배광 폭 ${ev.lamp.beamWidthCm}cm  ·  CRI ${ev.lamp.cri}  ·  조광 ${ev.lamp.dimmable ? "가능" : "고정"}`;
  page.drawText(specLine, { x: mx, y, size: 9.5, font: fontRegular, color: ink });
  y -= 16;
  for (const ln of wrapText(ev.lamp.specNote, 50)) {
    page.drawText(ln, { x: mx, y, size: 9.5, font: fontRegular, color: muted });
    y -= 14;
  }

  // GenRank live AI answer audit note
  y -= 14;
  page.drawLine({ start: { x: mx, y }, end: { x: width - mx, y }, thickness: 1, color: line });
  y -= 22;
  page.drawText("GenRank 실제 AI 응답 점검 요약", { x: mx, y, size: 12, font: fontBold, color: ink });
  y -= 18;
  const auditLines = [
    `질문 "눈 안 아픈 공부용 스탠드 추천해 줘" AI 응답 ${input.deskLampAnswers}건 중:`,
    `- KS 조도 기준(KS A 3011) 언급: ${input.deskLampKsCount} / ${input.deskLampAnswers}건`,
    `- 3:1 책상·방 눈부심 대비 경고: ${input.deskLampGlareCount} / ${input.deskLampAnswers}건`,
  ];
  for (const ln of auditLines) {
    page.drawText(ln, { x: mx, y, size: 9.8, font: fontRegular, color: ink });
    y -= 16;
  }

  // Footer
  y = 66;
  page.drawLine({ start: { x: mx, y: y + 18 }, end: { x: width - mx, y: y + 18 }, thickness: 0.75, color: line });
  page.drawText("출처: GenRank.com API v2 (products-home-lighting)", {
    x: mx,
    y,
    size: 9,
    font: fontBold,
    color: muted,
  });
  let displayUrl = input.genRankUrl;
  try {
    displayUrl = decodeURIComponent(input.genRankUrl);
  } catch {
    displayUrl = input.genRankUrl;
  }
  const urlLines = wrapText(displayUrl, 78);
  page.drawText(urlLines[0].slice(0, 82), { x: mx, y: y - 14, size: 8.5, font: fontRegular, color: muted });
  page.drawText(
    "안내: 스마트폰 카메라 추정 값은 자동 노출 특성상 절대 조도계가 아닌 상대 밝기/색온도 참고치입니다.",
    { x: mx, y: y - 28, size: 8, font: fontRegular, color: muted },
  );

  return doc.save();
}
