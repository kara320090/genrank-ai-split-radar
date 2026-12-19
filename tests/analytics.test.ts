import { describe, expect, it } from "vitest";
import {
  analyzeCategorySplit,
  analyzeCitationProfile,
  buildCategoryQuiz,
  classifySurfaceGroup,
  shuffleOptions,
} from "@/lib/analytics";
import {
  getDemoCitations,
  getDemoMatrix,
  getDemoRankings,
} from "@/lib/demo-data";
import type { CategoryMatrixResponse } from "@/types/genrank";

describe("classifySurfaceGroup", () => {
  it("classifies global and domestic AI surfaces accurately", () => {
    expect(classifySurfaceGroup({ model_id: "chatgpt", name: "ChatGPT" })).toBe("global");
    expect(classifySurfaceGroup({ model_id: "claude", name: "Claude" })).toBe("global");
    expect(classifySurfaceGroup({ model_id: "gemini", name: "Gemini" })).toBe("global");
    expect(classifySurfaceGroup({ model_id: "google-ai-overview", name: "Google AI 개요" })).toBe("global");
    expect(classifySurfaceGroup({ model_id: "naver-ai-briefing", name: "네이버 AI 브리핑" })).toBe("domestic");
    expect(classifySurfaceGroup({ model_id: "naver-ai-tab", name: "네이버 AI탭" })).toBe("domestic");
    expect(classifySurfaceGroup({ model_id: "custom-llm", name: "Unknown" })).toBe("other");
  });
});

describe("analyzeCategorySplit", () => {
  it("detects top-1 disagreement and strong split score on demo restaurant data", () => {
    const matrix = getDemoMatrix("services-restaurant-brands")!;
    const rankings = getDemoRankings("services-restaurant-brands")!;
    const result = analyzeCategorySplit(matrix, rankings);

    expect(result.top1Disagreement).toBe(true);
    expect(result.globalLeader?.name).toBe("버거킹");
    expect(result.domesticLeader?.name).toBe("맘스터치");
    expect(result.splitScore).toBeGreaterThanOrEqual(60);
    expect(result.verdict).toBe("high_split");
    expect(result.modelLeaders.length).toBe(6);
    expect(result.summaryText).toContain("버거킹");
    expect(result.summaryText).toContain("맘스터치");
  });

  it("produces low split score and consensus verdict when all models agree", () => {
    const baseMeta = getDemoMatrix("services-restaurant-brands")!.meta;
    const consensusMatrix: CategoryMatrixResponse = {
      meta: baseMeta,
      category: {
        key: "test-consensus",
        name_ko: "합의 테스트",
        name_en: "Consensus Test",
        level: 2,
        geo_mode: "country",
      },
      window: { from_week: "2026-11-22", to_week: "2026-12-13" },
      surfaces: [
        { model_id: "chatgpt", name: "ChatGPT", role: "scored", weight: 0.5 },
        { model_id: "naver-ai-briefing", name: "네이버 AI 브리핑", role: "scored", weight: 0.5 },
      ],
      rows: [
        {
          id: "a",
          slug: "brand-a",
          name: "브랜드A",
          rank: 1,
          pinned: false,
          cells: [
            { model_id: "chatgpt", trials: 20, mentions: 19 },
            { model_id: "naver-ai-briefing", trials: 20, mentions: 19 },
          ],
          total: { trials: 40, mentions: 38 },
        },
        {
          id: "b",
          slug: "brand-b",
          name: "브랜드B",
          rank: 2,
          pinned: false,
          cells: [
            { model_id: "chatgpt", trials: 20, mentions: 10 },
            { model_id: "naver-ai-briefing", trials: 20, mentions: 10 },
          ],
          total: { trials: 40, mentions: 20 },
        },
      ],
    };

    const result = analyzeCategorySplit(consensusMatrix);
    expect(result.top1Disagreement).toBe(false);
    expect(result.splitScore).toBe(0);
    expect(result.verdict).toBe("consensus");
  });
});

describe("analyzeCitationProfile", () => {
  it("uses all model answers as the denominator even when citations overlap", () => {
    const citations = getDemoCitations("services-restaurant-brands")!;
    const profile = analyzeCitationProfile(citations, {
      chatgpt: "ChatGPT",
      "naver-ai-briefing": "네이버 AI 브리핑",
    });

    expect(profile.models.length).toBe(6);
    for (const m of profile.models) {
      const answers = citations.answers.find((a) => a.model_id === m.model_id)!.answers;
      expect(m.totalResponses).toBe(answers);
      for (const segment of m.segments) {
        expect(segment.sharePct).toBe(Number((100 * segment.responses / answers).toFixed(1)));
      }
    }
    const naver = profile.models.find((m) => m.model_id === "naver-ai-briefing");
    expect(naver?.dominantType).toBe("portal");
  });
});

describe("buildCategoryQuiz", () => {
  it("builds 3 valid quiz questions from rankings and split analysis", () => {
    const matrix = getDemoMatrix("services-restaurant-brands")!;
    const rankings = getDemoRankings("services-restaurant-brands")!;
    const split = analyzeCategorySplit(matrix, rankings);
    const quiz = buildCategoryQuiz("외식 프랜차이즈", rankings, split);

    expect(quiz.length).toBe(3);
    for (const q of quiz) {
      expect(q.options.some((o) => o.id === q.correctId)).toBe(true);
      expect(q.comparisonBars.length).toBeGreaterThanOrEqual(3);
    }
  });
});

it("shuffles quiz choices without changing official order", () => {
  const ranks = ["A", "B", "C"];
  expect(shuffleOptions(ranks, () => 0)).toEqual(["B", "C", "A"]);
  expect(ranks).toEqual(["A", "B", "C"]);
});

it("does not turn a missing model group into a quiz answer", () => {
  const matrix = structuredClone(getDemoMatrix("services-restaurant-brands")!);
  matrix.surfaces = matrix.surfaces.filter(s => classifySurfaceGroup(s) === "global");
  const split = analyzeCategorySplit(matrix);
  expect(split.domesticLeader).toBeNull();
  expect(split.biggestGapBrand).toBeNull();
  expect(buildCategoryQuiz("test", null, split)).toEqual([]);
});
