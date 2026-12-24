import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { Mystery, Suspect } from "./cases";
import { discussion, type Slip } from "./lesson";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN = 36;
const CONTENT_WIDTH = A4_WIDTH - MARGIN * 2;

const INK = rgb(0.098, 0.18, 0.188);
const RED = rgb(0.639, 0.204, 0.125);
const TEAL = rgb(0.027, 0.361, 0.329);
const MUTED = rgb(0.32, 0.34, 0.31);
const PAPER = rgb(1, 0.992, 0.957);
const STRIPE = rgb(0.96, 0.945, 0.91);
const RULE = rgb(0.65, 0.62, 0.56);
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

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];
  for (const para of paragraphs) {
    if (!para) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const ch of para) {
      const next = current + ch;
      if (current && font.widthOfTextAtSize(next, size) > maxWidth) {
        lines.push(current.trimEnd());
        current = ch === " " ? "" : ch;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current.trimEnd());
  }
  return lines;
}

function drawLines(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  font: PDFFont,
  size: number,
  color: ReturnType<typeof rgb>,
  maxWidth: number,
  lineHeight = size * 1.45,
): number {
  const lines = wrapText(text, font, size, maxWidth);
  let cursor = y;
  for (const line of lines) {
    page.drawText(line, { x, y: cursor, size, font, color });
    cursor -= lineHeight;
  }
  return cursor;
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

function clueText(r: Suspect, i: number) {
  return `${r.cells[i].mentions} / ${r.cells[i].trials}`;
}

function drawWorksheetPage(
  page: PDFPage,
  fonts: { regular: PDFFont; bold: PDFFont },
  opts: { stamp: string; slip: Slip; c: Mystery; demo: boolean },
) {
  const { stamp, slip, c, demo } = opts;
  const accent = slip.team === "A" ? RED : TEAL;

  page.drawRectangle({
    x: 0,
    y: 0,
    width: A4_WIDTH,
    height: A4_HEIGHT,
    color: PAPER,
  });

  // Top accent bar
  page.drawRectangle({
    x: MARGIN,
    y: A4_HEIGHT - MARGIN - 4,
    width: CONTENT_WIDTH,
    height: 4,
    color: accent,
  });

  let y = A4_HEIGHT - MARGIN - 28;
  page.drawText(`미결 사건부 · 두 모둠 협력 수사지${demo ? " (예시 데이터)" : ""}`, {
    x: MARGIN,
    y,
    size: 9.5,
    font: fonts.bold,
    color: accent,
  });

  y -= 28;
  page.drawText(`${slip.team} 모둠 · 수사 기록`, {
    x: MARGIN,
    y,
    size: 22,
    font: fonts.bold,
    color: INK,
  });

  // Stamp line
  y -= 18;
  page.drawText(fitText(stamp, fonts.regular, 9.5, CONTENT_WIDTH), {
    x: MARGIN,
    y,
    size: 9.5,
    font: fonts.regular,
    color: MUTED,
  });

  y -= 22;
  y = drawLines(
    page,
    "익명 기록과 모든 숫자(언급 수 / 시도 수)가 정확히 같은 이름에 체크하세요. 상대 모둠과 겹치는 이름을 찾으면 결론을 낼 수 있습니다.",
    MARGIN,
    y,
    fonts.regular,
    10,
    INK,
    CONTENT_WIDTH,
    14.5,
  );

  // Table layout
  const tableTop = y - 10;
  const footerReserve = 104;
  const availableHeight = tableTop - (MARGIN + footerReserve);
  const cols = slip.ids.length;
  const nameColWidth = Math.max(170, CONTENT_WIDTH - cols * 92);
  const dataColWidth = (CONTENT_WIDTH - nameColWidth) / Math.max(1, cols);

  const headerH = 24;
  const targetH = 24;
  const rowCount = c.pool.length;
  const rawRowH = (availableHeight - headerH - targetH) / Math.max(1, rowCount);
  const rowH = Math.max(13, Math.min(26, rawRowH));
  const cellFontSize = Math.max(7.5, Math.min(10, rowH * 0.52));

  // Header row 1: column names
  let ty = tableTop;
  page.drawRectangle({
    x: MARGIN,
    y: ty - headerH,
    width: CONTENT_WIDTH,
    height: headerH,
    color: INK,
  });
  page.drawText("□  후보 이름", {
    x: MARGIN + 8,
    y: ty - headerH + 7,
    size: 9.5,
    font: fonts.bold,
    color: WHITE,
  });
  slip.ids.forEach((id, idx) => {
    const label = fitText(c.target.cells[id].name, fonts.bold, 9, dataColWidth - 8);
    const w = fonts.bold.widthOfTextAtSize(label, 9);
    const cx = MARGIN + nameColWidth + idx * dataColWidth + (dataColWidth - w) / 2;
    page.drawText(label, { x: cx, y: ty - headerH + 7.5, size: 9, font: fonts.bold, color: WHITE });
  });

  // Header row 2: anonymous target record
  ty -= headerH;
  page.drawRectangle({
    x: MARGIN,
    y: ty - targetH,
    width: CONTENT_WIDTH,
    height: targetH,
    color: accent,
  });
  page.drawText("익명 기록 (기준)", {
    x: MARGIN + 8,
    y: ty - targetH + 7,
    size: 9.5,
    font: fonts.bold,
    color: WHITE,
  });
  slip.ids.forEach((id, idx) => {
    const val = clueText(c.target, id);
    const w = fonts.bold.widthOfTextAtSize(val, 9.5);
    const cx = MARGIN + nameColWidth + idx * dataColWidth + (dataColWidth - w) / 2;
    page.drawText(val, { x: cx, y: ty - targetH + 7, size: 9.5, font: fonts.bold, color: WHITE });
  });

  // Candidate rows
  ty -= targetH;
  c.pool.forEach((row, rIdx) => {
    const ry = ty - rowH;
    if (rIdx % 2 === 1) {
      page.drawRectangle({
        x: MARGIN,
        y: ry,
        width: CONTENT_WIDTH,
        height: rowH,
        color: STRIPE,
      });
    }
    page.drawRectangle({
      x: MARGIN,
      y: ry,
      width: CONTENT_WIDTH,
      height: rowH,
      borderColor: RULE,
      borderWidth: 0.5,
    });
    // Checkbox square
    const boxSize = Math.min(9, rowH - 4);
    const boxY = ry + (rowH - boxSize) / 2;
    page.drawRectangle({
      x: MARGIN + 7,
      y: boxY,
      width: boxSize,
      height: boxSize,
      borderColor: INK,
      borderWidth: 0.8,
      color: WHITE,
    });
    const textY = ry + (rowH - cellFontSize) / 2 + 1;
    const nameLabel = fitText(row.name, fonts.regular, cellFontSize, nameColWidth - 26);
    page.drawText(nameLabel, {
      x: MARGIN + 21,
      y: textY,
      size: cellFontSize,
      font: fonts.regular,
      color: INK,
    });
    slip.ids.forEach((id, idx) => {
      const val = clueText(row, id);
      const w = fonts.regular.widthOfTextAtSize(val, cellFontSize);
      const colX = MARGIN + nameColWidth + idx * dataColWidth;
      page.drawLine({
        start: { x: colX, y: ry },
        end: { x: colX, y: ry + rowH },
        thickness: 0.5,
        color: RULE,
      });
      page.drawText(val, {
        x: colX + (dataColWidth - w) / 2,
        y: textY,
        size: cellFontSize,
        font: fonts.regular,
        color: INK,
      });
    });
    ty = ry;
  });

  // Memo box & footer
  const memoTop = Math.max(MARGIN + 34, ty - 14);
  const memoHeight = 52;
  page.drawRectangle({
    x: MARGIN,
    y: Math.max(MARGIN + 22, memoTop - memoHeight),
    width: CONTENT_WIDTH,
    height: memoHeight,
    borderColor: RULE,
    borderWidth: 0.8,
    color: WHITE,
  });
  page.drawText("상대 모둠과 겹친 후보 · 더 확인하고 싶은 증거 메모", {
    x: MARGIN + 10,
    y: Math.max(MARGIN + 22, memoTop - memoHeight) + memoHeight - 15,
    size: 8.5,
    font: fonts.bold,
    color: MUTED,
  });

  page.drawText(
    "학생 이름·개인정보를 적지 않습니다. · 출처: GenRank.com",
    {
      x: MARGIN,
      y: MARGIN + 4,
      size: 8,
      font: fonts.regular,
      color: MUTED,
    },
  );
  const pageTag = `${slip.team === "A" ? "1" : "2"} / 3 · 학생 배부용 (${slip.team} 모둠)`;
  const tagW = fonts.regular.widthOfTextAtSize(pageTag, 8);
  page.drawText(pageTag, {
    x: A4_WIDTH - MARGIN - tagW,
    y: MARGIN + 4,
    size: 8,
    font: fonts.regular,
    color: MUTED,
  });
}

function drawTeacherPage(
  page: PDFPage,
  fonts: { regular: PDFFont; bold: PDFFont },
  opts: { stamp: string; slips: [Slip, Slip]; c: Mystery; demo: boolean },
) {
  const { stamp, slips, c, demo } = opts;
  const solution = slips[0].names.filter((r) => slips[1].names.includes(r));
  const result =
    (solution.length > 1 ? "증거 불충분 · " : "") +
    solution.map((r) => r.name).join(" · ");

  page.drawRectangle({
    x: 0,
    y: 0,
    width: A4_WIDTH,
    height: A4_HEIGHT,
    color: PAPER,
  });

  page.drawRectangle({
    x: MARGIN,
    y: A4_HEIGHT - MARGIN - 4,
    width: CONTENT_WIDTH,
    height: 4,
    color: RED,
  });

  let y = A4_HEIGHT - MARGIN - 28;
  page.drawText(`교사용 전용 · 배부 전에 이 페이지를 분리하세요${demo ? " (예시 데이터)" : ""}`, {
    x: MARGIN,
    y,
    size: 9.5,
    font: fonts.bold,
    color: RED,
  });

  y -= 28;
  page.drawText("교사용 해설 · 정답 및 토론 안내", {
    x: MARGIN,
    y,
    size: 22,
    font: fonts.bold,
    color: INK,
  });

  y -= 18;
  page.drawText(fitText(stamp, fonts.regular, 9.5, CONTENT_WIDTH), {
    x: MARGIN,
    y,
    size: 9.5,
    font: fonts.regular,
    color: MUTED,
  });

  // Verdict box
  y -= 22;
  const boxH = 56;
  page.drawRectangle({
    x: MARGIN,
    y: y - boxH,
    width: CONTENT_WIDTH,
    height: boxH,
    color: INK,
  });
  page.drawText("최종 판정 (두 모둠 공통 후보)", {
    x: MARGIN + 14,
    y: y - 18,
    size: 9,
    font: fonts.bold,
    color: rgb(0.85, 0.92, 0.69),
  });
  page.drawText(fitText(result, fonts.bold, 16, CONTENT_WIDTH - 28), {
    x: MARGIN + 14,
    y: y - 42,
    size: 16,
    font: fonts.bold,
    color: WHITE,
  });
  y -= boxH + 22;

  // Team breakdowns
  for (const s of slips) {
    const accent = s.team === "A" ? RED : TEAL;
    page.drawRectangle({
      x: MARGIN,
      y: y - 6,
      width: 4,
      height: 16,
      color: accent,
    });
    page.drawText(`${s.team} 모둠 정답 명단 (${s.names.length}개 · 단서 ${s.ids.length}장)`, {
      x: MARGIN + 12,
      y: y - 2,
      size: 12,
      font: fonts.bold,
      color: accent,
    });
    y -= 20;
    const clueSummary = s.ids
      .map((id) => `${c.target.cells[id].name} ${clueText(c.target, id)}`)
      .join(" · ");
    y = drawLines(page, `배부 단서: ${clueSummary}`, MARGIN + 12, y, fonts.regular, 9.5, MUTED, CONTENT_WIDTH - 12, 14);
    y = drawLines(
      page,
      `맞는 후보: ${s.names.map((r) => r.name).join(" · ")}`,
      MARGIN + 12,
      y - 2,
      fonts.bold,
      10.5,
      INK,
      CONTENT_WIDTH - 12,
      16,
    );
    y -= 14;
  }

  // Discussion prompt
  page.drawLine({
    start: { x: MARGIN, y: y + 4 },
    end: { x: A4_WIDTH - MARGIN, y: y + 4 },
    thickness: 0.8,
    color: RULE,
  });
  y -= 16;
  page.drawText("수업 토론 질문", {
    x: MARGIN,
    y,
    size: 12,
    font: fonts.bold,
    color: INK,
  });
  y -= 18;
  y = drawLines(page, discussion(c), MARGIN, y, fonts.regular, 10.5, INK, CONTENT_WIDTH, 16);
  y -= 16;

  // Counterexamples
  page.drawText("단서별 반례 (단서 한 장을 빼면 돌아오는 후보)", {
    x: MARGIN,
    y,
    size: 12,
    font: fonts.bold,
    color: INK,
  });
  y -= 18;
  for (const id of c.best) {
    const returning = c
      .match(c.best.filter((j) => j !== id))
      .filter((r) => !solution.includes(r))
      .map((r) => r.name)
      .join(" · ");
    y = drawLines(
      page,
      `· ${c.target.cells[id].name} 단서를 빼면: ${returning || "추가 후보 없음"}`,
      MARGIN + 4,
      y,
      fonts.regular,
      10,
      INK,
      CONTENT_WIDTH - 4,
      15,
    );
    y -= 2;
  }

  y -= 14;
  page.drawText("수업 진행 요약 (3분)", {
    x: MARGIN,
    y,
    size: 11.5,
    font: fonts.bold,
    color: INK,
  });
  y -= 17;
  const steps = [
    "1. 앞의 1·2쪽을 각각 A 모둠, B 모둠에 나눠 줍니다.",
    "2. 각 모둠은 자기 단서와 일치하는 이름을 체크하고 코드를 교사에게 알립니다.",
    "3. 교사 화면에 두 코드를 입력해 공통 후보·오답·누락을 함께 대조합니다.",
    "4. 결론이 '증거 불충분'이라면 개별 질문 기록과 실제 응답 원문이 왜 필요한지 토론합니다.",
  ];
  for (const line of steps) {
    y = drawLines(page, line, MARGIN + 4, y, fonts.regular, 9.5, MUTED, CONTENT_WIDTH - 4, 14.5);
  }

  // Footer
  page.drawText("출처: GenRank.com · 언급 횟수만으로 응답 원문이나 품질을 단정할 수 없습니다.", {
    x: MARGIN,
    y: MARGIN + 4,
    size: 8,
    font: fonts.regular,
    color: MUTED,
  });
  const pageTag = "3 / 3 · 교사용 해설";
  const tagW = fonts.regular.widthOfTextAtSize(pageTag, 8);
  page.drawText(pageTag, {
    x: A4_WIDTH - MARGIN - tagW,
    y: MARGIN + 4,
    size: 8,
    font: fonts.regular,
    color: MUTED,
  });
}

export async function buildLessonPdf(opts: {
  topicLabel: string;
  period: string;
  roundNumber: number;
  c: Mystery;
  slips: [Slip, Slip];
  demo: boolean;
}): Promise<Uint8Array> {
  const { topicLabel, period, roundNumber, c, slips, demo } = opts;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const { regularBytes: reg, boldBytes: bld } = await loadFonts();
  const [regular, bold] = await Promise.all([
    doc.embedFont(reg, { subset: false }),
    doc.embedFont(bld, { subset: false }),
  ]);
  const num = String(roundNumber).padStart(2, "0");
  const stamp = `${topicLabel} · 사건 ${num} · ${period} · GenRank.com${demo ? " (예시)" : ""}`;

  doc.setTitle(`${topicLabel} 사건 ${num} · 미결 사건부 활동지 및 해설`);
  doc.setAuthor("미결 사건부 (GenRank.com API v2)");

  const pageA = doc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawWorksheetPage(pageA, { regular, bold }, { stamp, slip: slips[0], c, demo });

  const pageB = doc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawWorksheetPage(pageB, { regular, bold }, { stamp, slip: slips[1], c, demo });

  const pageT = doc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawTeacherPage(pageT, { regular, bold }, { stamp, slips, c, demo });

  return doc.save();
}
