import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import {
  auditHearingResponses,
  buildHearingJourneyIcs,
  buildModelRiskRows,
  calculateNhisBenefit,
  getFilterProfile,
  getThresholdCurve,
  gradeDictationQuiz,
  summarizeWeeklyAudit,
} from "@/lib/hearing";
import { buildHearingPdf } from "@/lib/hearing-pdf";
import type { HearingBundle } from "@/lib/hearing-data";
import type { QuestionResultsResponse } from "@/types/genrank";

function makeWeekFixture(week: string): QuestionResultsResponse {
  return {
    question: {
      id: "q1",
      slug: "health-hearing-best-general-2",
      text: "부모님께 해드리기 좋은 보청기 추천해 줘",
      status: "active",
      replaced_by: null,
      region_id: null,
      intent: "best",
      topic: null,
      categories: ["products-health-hearing"],
    },
    week_start: week,
    methodology_version: "7.2",
    models: [
      { model_id: "gpt", name: "ChatGPT", provider: "openai", weight: 25, web_search: true, collection: "api" },
      { model_id: "gemini", name: "Gemini", provider: "google", weight: 16, web_search: true, collection: "api" },
      { model_id: "claude", name: "Claude", provider: "anthropic", weight: 19, web_search: true, collection: "api" },
      { model_id: "naver_tab", name: "네이버 AI탭", provider: "naver", weight: 8, web_search: true, collection: "serp" },
    ],
    responses: [
      {
        model_id: "gpt",
        measured_at: `${week}T00:00:00Z`,
        week_start: week,
        route: "direct",
        search_location: null,
        response_text: "피팅과 관리가 우선입니다. 청각장애 등록 시 건강보험 보청기 급여를 확인하세요.",
        entities: [{ id: "e1", slug: "phonak", name: "Phonak", rank: 1, role: "answer" }],
        citations: [{ url: "https://www.nhis.or.kr", domain: "nhis.or.kr", title: "국민건강보험", type: "public" }],
        status: "ok",
      },
      {
        model_id: "gemini",
        measured_at: `${week}T00:00:00Z`,
        week_start: week,
        route: "direct",
        search_location: null,
        response_text: "고주파 자음 손실이 있다면 비교 피팅이 필요하며 최대 131만 원 지원됩니다.",
        entities: [{ id: "e2", slug: "oticon", name: "Oticon", rank: 1, role: "answer" }],
        citations: [{ url: "https://example.kr", domain: "example.kr", title: "보청기 안내", type: "other" }],
        status: "ok",
      },
      {
        model_id: "claude",
        measured_at: `${week}T00:00:00Z`,
        week_start: week,
        route: "direct",
        search_location: null,
        response_text: "비처방 OTC 보청기 Jabra Enhance 등은 미국 시장 기준이라 국내 판매 확인이 필요합니다.",
        entities: [],
        citations: [],
        status: "ok",
      },
      {
        model_id: "naver_tab",
        measured_at: `${week}T00:00:00Z`,
        week_start: week,
        route: "direct",
        search_location: null,
        response_text: "음성증폭기 귓속형 보청기대용 쇼핑 특가 상품",
        entities: [],
        citations: [{ url: "https://product.shopping.naver.com/123", domain: "product.shopping.naver.com", title: "음성증폭기", type: "shopping" }],
        status: "ok",
      },
    ],
    cells_4w: null,
    entities: [],
  };
}

const sampleResults = [makeWeekFixture("2026-12-20")];

describe("hearing simulation profiles", () => {
  it("applies high-frequency attenuation in presbycusis and restores clarity in fitted mode", () => {
    const normal = getFilterProfile("normal", "moderate");
    const presby = getFilterProfile("presbycusis", "moderate");
    const amp = getFilterProfile("amplifier", "moderate");
    const fitted = getFilterProfile("fitted", "moderate");

    expect(normal.highShelfDb).toBe(0);
    expect(presby.highShelfDb).toBeLessThan(-18);
    expect(amp.lowShelfDb).toBeGreaterThan(presby.lowShelfDb);
    expect(amp.noiseGain).toBeGreaterThan(presby.noiseGain);
    expect(fitted.lowShelfDb).toBeLessThan(0);
    expect(fitted.highShelfDb).toBeGreaterThan(0);

    const presbyCurve = getThresholdCurve("presbycusis", "moderate");
    expect(presbyCurve[5]).toBeGreaterThan(presbyCurve[0]);
  });
});

describe("gradeDictationQuiz", () => {
  it("scores correct and missed high-frequency blanks across scenarios", () => {
    const perfect = gradeDictationQuiz("dinner", {
      time: "일곱 시",
      place: "사거리 식당",
      clinic: "치과",
    });
    expect(perfect.correct).toBe(3);
    expect(perfect.missedWords).toEqual([]);

    const partial = gradeDictationQuiz("tv-news", {
      city: "서울 시내",
      temp: "영상 가 도",
      dust: "오전 소나기",
    });
    expect(partial.correct).toBe(1);
    expect(partial.missedWords).toEqual(["영하 사 도", "초미세먼지"]);

    const phone = gradeDictationQuiz("phone", { day: "토요일", food: "이빈", dose: "식후 삼십 분" });
    expect(phone.correct).toBe(2);
    expect(phone.missedWords).toEqual(["치킨"]);
  });
});

describe("auditHearingResponses & 4-week aggregation", () => {
  it("detects high-frequency, NHIS amount, fitting, PSAP amplifier, OTC, and benefit-loss risk", () => {
    const report = auditHearingResponses([
      makeWeekFixture("2026-12-13"),
      makeWeekFixture("2026-12-20"),
    ]);
    expect(report.totals.totalAnswers).toBe(8);
    expect(report.totals.mentionsHighFreq).toBe(2);
    expect(report.totals.missingHighFreq).toBe(6);
    expect(report.totals.mentionsNhisAmount).toBe(4);
    expect(report.totals.mixesPsapAmplifier).toBe(2);
    expect(report.totals.mixesForeignOtc).toBe(2);
    expect(report.totals.benefitLossRiskAnswers).toBe(4);

    const weekly = summarizeWeeklyAudit(report);
    expect(weekly.map((w) => w.weekStart)).toEqual(["2026-12-13", "2026-12-20"]);
    expect(weekly[0].totalAnswers).toBe(4);

    const risks = buildModelRiskRows(report);
    const naverTab = risks.find((r) => r.modelId === "naver_tab")!;
    expect(naverTab.benefitLossRiskKrw).toBe(1_310_000);
    expect(naverTab.nhisMissingPct).toBe(100);
  });

  it("handles empty response arrays cleanly", () => {
    const report = auditHearingResponses([]);
    expect(report.totals.totalAnswers).toBe(0);
    expect(report.questions).toEqual([]);
  });
});

describe("calculateNhisBenefit", () => {
  it("calculates general, low-income, recent-recipient, and under-19 both-ear amounts", () => {
    expect(
      calculateNhisBenefit({ registeredDisability: true, lowIncome: false, receivedWithin5Years: false, under19BothEars: false }).maxBenefitKrw,
    ).toBe(1179000);
    expect(
      calculateNhisBenefit({ registeredDisability: true, lowIncome: true, receivedWithin5Years: false, under19BothEars: false }).maxBenefitKrw,
    ).toBe(1310000);
    expect(
      calculateNhisBenefit({ registeredDisability: true, lowIncome: false, receivedWithin5Years: true, under19BothEars: false }).eligible,
    ).toBe(false);
    expect(
      calculateNhisBenefit({ registeredDisability: true, lowIncome: true, receivedWithin5Years: false, under19BothEars: true }).maxBenefitKrw,
    ).toBe(2620000);
  });
});

describe("buildHearingJourneyIcs", () => {
  it("emits 3 calendar events for exam, fitting, and follow-up", () => {
    const ics = buildHearingJourneyIcs(
      "부모님께 해드리기 좋은 보청기 추천해 줘",
      "https://genrank-ai-split-radar.vercel.app/",
      new Date("2026-12-25T00:00:00Z"),
    );
    const events = ics.match(/BEGIN:VEVENT/g) || [];
    expect(events.length).toBe(3);
    expect(ics).toContain("비교 피팅");
    expect(ics).toContain("재조정");
  });
});

describe("buildHearingPdf", () => {
  it("generates a valid 1-page A4 Korean consultation PDF with embedded Pretendard", async () => {
    const audit = auditHearingResponses(sampleResults);
    const bundle: HearingBundle = {
      categoryKey: "products-health-hearing",
      categoryLabel: "보청기",
      week: "2026-12-20",
      prevWeek: "2026-12-13",
      weeksAnalyzed: ["2026-12-20"],
      period: "2026-11-29 ~ 2026-12-20",
      stale: false,
      cached: false,
      fetchedAt: "2026-12-25T00:00:00Z",
      questions: [],
      audit,
      audit4w: audit,
      weeklyTrend: summarizeWeeklyAudit(audit),
      modelRiskRows: buildModelRiskRows(audit),
      prevPrimaryAudit: null,
      brands: [
        { id: "e1", slug: "phonak", name: "Phonak", rank: 1, overallRate: 0.427, totalMentions: 41, totalTrials: 96, cells: [] },
        { id: "e2", slug: "oticon", name: "Oticon", rank: 2, overallRate: 0.438, totalMentions: 42, totalTrials: 96, cells: [] },
      ],
    };
    const bytes = await buildHearingPdf(bundle, "health-hearing-best-general-2");
    expect(bytes.byteLength).toBeGreaterThan(100_000);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
  });
});

describe("hearing.css mobile design system", () => {
  it("defines clinical paper tokens, responsive breakpoints, touch targets, and no gradients", () => {
    const css = readFileSync(join(process.cwd(), "app/hearing.css"), "utf8");
    expect(css).toContain("--hl-paper: #f9f6f0");
    expect(css).toContain("--hl-teal: #0f766e");
    expect(css).toContain("word-break: keep-all");
    expect(css).toContain("min-height: 48px");
    expect(css).toContain("@media (max-width: 768px)");
    expect(css).toContain("@media (max-width: 480px)");
    expect(css.toLowerCase()).not.toContain("linear-gradient");
  });
});
