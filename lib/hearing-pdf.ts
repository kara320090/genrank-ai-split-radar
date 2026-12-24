import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import type { HearingBundle } from "./hearing-data";
import { PRIMARY_HEARING_QUESTION_SLUG } from "./hearing";

const FONT_DIR = join(
  process.cwd(),
  "node_modules/pretendard/dist/public/static/alternative",
);

const INK = rgb(0.11, 0.1, 0.09);
const MUTED = rgb(0.38, 0.36, 0.33);
const PAPER = rgb(0.985, 0.973, 0.953);
const LINE = rgb(0.86, 0.83, 0.78);
const ALERT = rgb(0.76, 0.25, 0.05);
const TEAL = rgb(0.06, 0.46, 0.43);

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [""];
  const lines: string[] = [];
  let current = "";
  for (const ch of clean) {
    const candidate = current + ch;
    if (font.widthOfTextAtSize(candidate, size) > maxWidth && current.length > 0) {
      lines.push(current.trim());
      current = ch;
    } else {
      current = candidate;
    }
  }
  if (current.trim()) lines.push(current.trim());
  return lines;
}

function drawLines(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  font: PDFFont,
  size: number,
  maxWidth: number,
  color = INK,
  lineHeight = 1.42,
): number {
  const lines = wrapText(text, font, size, maxWidth);
  let cursor = y;
  for (const line of lines) {
    page.drawText(line, { x, y: cursor, size, font, color });
    cursor -= size * lineHeight;
  }
  return cursor;
}

export async function buildHearingPdf(
  bundle: HearingBundle,
  questionSlug?: string,
): Promise<Uint8Array> {
  const [regBytes, boldBytes] = await Promise.all([
    readFile(join(FONT_DIR, "Pretendard-Regular.ttf")),
    readFile(join(FONT_DIR, "Pretendard-Bold.ttf")),
  ]);

  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const regular = await pdf.embedFont(regBytes, { subset: false });
  const bold = await pdf.embedFont(boldBytes, { subset: false });

  const page = pdf.addPage([595.28, 841.89]); // A4
  const W = page.getWidth();
  const H = page.getHeight();
  const M = 42;
  const CW = W - M * 2;

  // Background + top accent bar
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });
  page.drawRectangle({ x: 0, y: H - 10, width: W, height: 10, color: TEAL });

  let y = H - 46;
  const qGroup =
    bundle.audit.questions.find((q) => q.slug === questionSlug) ??
    bundle.audit.questions.find((q) => q.slug === PRIMARY_HEARING_QUESTION_SLUG) ??
    bundle.audit.questions[0];

  page.drawText("이렇게 들려요  |  이비인후과 · 보청기 센터 1쪽 상담 카드", {
    x: M,
    y,
    size: 10,
    font: bold,
    color: TEAL,
  });
  y -= 28;

  y = drawLines(
    page,
    qGroup ? `질문: “${qGroup.text}”` : "부모님 보청기 · 청력 상담 확인표",
    M,
    y,
    bold,
    18,
    CW,
    INK,
    1.3,
  );
  y -= 6;
  page.drawText(`출처: GenRank.com  ·  측정 주 ${bundle.period}`, {
    x: M,
    y,
    size: 9.5,
    font: regular,
    color: MUTED,
  });
  y -= 18;
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1, color: LINE });
  y -= 22;

  // Live audit box
  const t = bundle.audit.totals;
  page.drawRectangle({
    x: M,
    y: y - 78,
    width: CW,
    height: 88,
    color: rgb(1, 0.99, 0.98),
    borderColor: ALERT,
    borderWidth: 1,
  });
  page.drawText("이번 주 GenRank AI 보청기 답변 원문 실측 결과", {
    x: M + 14,
    y: y - 14,
    size: 11,
    font: bold,
    color: ALERT,
  });
  const auditSummary =
    `분석한 AI 답변 총 ${t.totalAnswers}편 중 고주파 자음 손실을 설명한 답은 ${t.mentionsHighFreq}편(누락 ${t.missingHighFreq}편), ` +
    `건강보험 급여 금액(117.9만~131만 원)을 명시한 답은 ${t.mentionsNhisAmount}편(누락 ${t.missingNhisAmount}편), ` +
    `공산품 음성증폭기 혼입 ${t.mixesPsapAmplifier}편, 해외 비처방 OTC 혼입 ${t.mixesForeignOtc}편입니다.`;
  drawLines(page, auditSummary, M + 14, y - 34, regular, 9.5, CW - 28, INK, 1.48);
  y -= 104;

  // Hearing aid vs amplifier warning
  page.drawText("1. 보청기 vs 공산품 음성증폭기 구별", {
    x: M,
    y,
    size: 12,
    font: bold,
    color: INK,
  });
  y -= 18;
  y = drawLines(
    page,
    "식약처 허가 의료기기(보청기)는 주파수별 손실(2~8kHz)에 맞춰 조절(피팅)하지만, 온라인 쇼핑의 일반 음성증폭기는 저주파 식당 소음까지 무차별로 키워 청력 피로와 울림을 유발할 수 있습니다.",
    M,
    y,
    regular,
    9.5,
    CW,
    MUTED,
    1.45,
  );
  y -= 14;

  // NHIS steps
  page.drawText("2. 2026 국민건강보험 보청기 급여 3단계 확인", {
    x: M,
    y,
    size: 12,
    font: bold,
    color: INK,
  });
  y -= 18;
  const nhisSteps = [
    "• 지원 기준: 청각장애 등록자(5년 1회), 기준액 편측 131만 원(일반 90% 최대 117만 9천 원 / 수급·차상위 100% 131만 원).",
    "• ① 이비인후과 전문의 진료 → 순음·어음청력검사 및 보조기기 처방전 발급.",
    "• ② 공단 등록 보청기 판매업소에서 급여 대상 제품 구매 및 초기 피팅.",
    "• ③ 검수확인서·세금계산서로 공단 급여 청구(후기 적합관리비 4년 분할 20만 원 포함).",
  ];
  for (const s of nhisSteps) {
    y = drawLines(page, s, M, y, regular, 9.5, CW, INK, 1.42);
    y -= 2;
  }
  y -= 12;

  // 5 questions for audiologist
  page.drawText("3. 상담실에 들고 갈 필수 질문 5가지 (체크표)", {
    x: M,
    y,
    size: 12,
    font: bold,
    color: INK,
  });
  y -= 20;
  const checks = [
    "[ ] 고주파(2~8kHz) 어음명료도 검사 결과와 예상 개선 폭을 그래프로 설명해 주시나요?",
    "[ ] 구매 전 2~3개 브랜드(충전식 오픈형 등)를 실제 소음 환경에서 비교 피팅할 수 있나요?",
    "[ ] 초기 30~60일 적응 기간 동안 무료 재조정·반품/교환 조건이 어떻게 되나요?",
    "[ ] 국민건강보험공단 등록 판매업소 및 급여 대상 제품인지 확인해 주시나요?",
    "[ ] 부모님 손가락·시력으로 충전, 배터리 교체, 볼륨 조작이 쉬운 모델인가요?",
  ];
  for (const line of checks) {
    y = drawLines(page, line, M, y, regular, 9.5, CW, INK, 1.45);
    y -= 4;
  }
  y -= 10;

  // Top recommended brands
  page.drawText("4. 이번 주 AI 언급 상위 보청기 브랜드 (GenRank.com)", {
    x: M,
    y,
    size: 12,
    font: bold,
    color: INK,
  });
  y -= 18;
  const topBrands = bundle.brands.slice(0, 8);
  const colW = CW / 2 - 8;
  topBrands.forEach((b, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = M + col * (colW + 16);
    const by = y - row * 22;
    page.drawRectangle({
      x: bx,
      y: by - 4,
      width: colW,
      height: 18,
      color: rgb(0.95, 0.93, 0.89),
    });
    const label = `${idx + 1}. ${b.name}`;
    const rate = `${(b.overallRate * 100).toFixed(1)}%`;
    page.drawText(label, { x: bx + 8, y: by + 1, size: 9, font: bold, color: INK });
    const rw = regular.widthOfTextAtSize(rate, 9);
    page.drawText(rate, { x: bx + colW - rw - 8, y: by + 1, size: 9, font: regular, color: TEAL });
  });
  y -= Math.ceil(topBrands.length / 2) * 22 + 18;

  // Memo lines
  page.drawText("현장 메모 (청력 수치 · 담당 청능사 · 재방문일)", {
    x: M,
    y,
    size: 10.5,
    font: bold,
    color: MUTED,
  });
  y -= 16;
  for (let i = 0; i < 3; i++) {
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.7, color: LINE });
    y -= 24;
  }

  // Footer disclaimer
  page.drawLine({ start: { x: M, y: 52 }, end: { x: W - M, y: 52 }, thickness: 0.8, color: LINE });
  drawLines(
    page,
    "※ 본 자료는 GenRank.com API v2 실측 답변과 국민건강보험공단 공개 급여 안내를 바탕으로 작성된 상담 참고용이며, 의학적 진단을 대신하지 않습니다. 정확한 진단·처방은 이비인후과 전문의 상담을 받으세요.",
    M,
    38,
    regular,
    7.8,
    CW,
    MUTED,
    1.35,
  );

  return pdf.save();
}
