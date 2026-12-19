import type {
  CategoryCitationsResponse,
  CategoryMatrixResponse,
  CategoryRankingsResponse,
  CitationModelBreakdown,
  CitationProfile,
  CitationType,
  MatrixSurface,
  ModelLeaderCard,
  QuizQuestion,
  SplitAnalysis,
  SplitBrandRow,
  SurfaceGroup,
} from "@/types/genrank";

export const CITATION_TYPE_LABELS: Record<CitationType, string> = {
  portal: "포털",
  community: "커뮤니티",
  media: "미디어·뉴스",
  shopping: "쇼핑",
  reference: "백과·참고",
  public: "공공기관",
  social: "SNS",
  directory: "지도·디렉토리",
  other: "기타",
};

export const CITATION_TYPE_COLORS: Record<CitationType, string> = {
  portal: "#10B981",
  community: "#F59E0B",
  media: "#3B82F6",
  shopping: "#EC4899",
  reference: "#6366F1",
  public: "#0EA5E9",
  social: "#F97316",
  directory: "#14B8A6",
  other: "#94A3B8",
};

export function classifySurfaceGroup(surface: Pick<MatrixSurface, "model_id" | "name">): SurfaceGroup {
  const hay = `${surface.model_id} ${surface.name}`.toLowerCase();
  if (hay.includes("naver") || hay.includes("네이버") || hay.includes("clova") || hay.includes("kakao")) {
    return "domestic";
  }
  if (
    hay.includes("gpt") ||
    hay.includes("openai") ||
    hay.includes("claude") ||
    hay.includes("anthropic") ||
    hay.includes("gemini") ||
    hay.includes("google") ||
    hay.includes("구글") ||
    hay.includes("perplexity")
  ) {
    return "global";
  }
  return "other";
}

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function analyzeCategorySplit(
  matrix: CategoryMatrixResponse,
  rankings?: CategoryRankingsResponse | null
): SplitAnalysis {
  const rankMap = new Map<string, { rank: number; previous_rank: number | null; score: number }>();
  if (rankings) {
    for (const r of rankings.rankings) {
      rankMap.set(r.id, {
        rank: r.rank,
        previous_rank: r.previous_rank,
        score: r.score,
      });
    }
  }

  const surfacesWithGroup = matrix.surfaces.map((s) => ({
    ...s,
    group: classifySurfaceGroup(s),
  }));

  const rows: SplitBrandRow[] = matrix.rows.map((row) => {
    const rankInfo = rankMap.get(row.id);
    const cells = surfacesWithGroup.map((sf) => {
      const cell = row.cells.find((c) => c.model_id === sf.model_id);
      const trials = cell?.trials ?? 0;
      const mentions = cell?.mentions ?? 0;
      const rate = trials > 0 ? mentions / trials : 0;
      return {
        model_id: sf.model_id,
        name: sf.name,
        group: sf.group,
        mentions,
        trials,
        rate,
      };
    });

    const globalRates = cells.filter((c) => c.group === "global" && c.trials > 0).map((c) => c.rate);
    const domesticRates = cells.filter((c) => c.group === "domestic" && c.trials > 0).map((c) => c.rate);
    const activeRates = cells.filter((c) => c.trials > 0).map((c) => c.rate);

    const globalAvgRate = avg(globalRates);
    const domesticAvgRate = avg(domesticRates);
    const gapPctPoints =
      globalAvgRate !== null && domesticAvgRate !== null
        ? Number(((globalAvgRate - domesticAvgRate) * 100).toFixed(1))
        : 0;
    const maxSpreadPctPoints =
      activeRates.length >= 2
        ? Number(((Math.max(...activeRates) - Math.min(...activeRates)) * 100).toFixed(1))
        : 0;

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      rank: rankInfo?.rank ?? row.rank,
      previousRank: rankInfo?.previous_rank ?? null,
      score: rankInfo?.score ?? null,
      totalMentions: row.total.mentions,
      totalTrials: row.total.trials,
      overallRate: row.total.trials > 0 ? row.total.mentions / row.total.trials : 0,
      globalAvgRate,
      domesticAvgRate,
      gapPctPoints,
      maxSpreadPctPoints,
      cells,
    };
  });

  // Per-model #1 leaders
  const modelLeaders: ModelLeaderCard[] = [];
  for (const sf of surfacesWithGroup) {
    let best: { row: SplitBrandRow; rate: number; mentions: number; trials: number } | null = null;
    for (const row of rows) {
      const cell = row.cells.find((c) => c.model_id === sf.model_id);
      if (!cell || cell.trials === 0) continue;
      if (
        !best ||
        cell.rate > best.rate ||
        (cell.rate === best.rate && cell.mentions > best.mentions)
      ) {
        best = { row, rate: cell.rate, mentions: cell.mentions, trials: cell.trials };
      }
    }
    if (best && best.mentions > 0) {
      modelLeaders.push({
        model_id: sf.model_id,
        name: sf.name,
        group: sf.group,
        weight: sf.weight,
        brandId: best.row.id,
        brandSlug: best.row.slug,
        brandName: best.row.name,
        rate: best.rate,
        mentions: best.mentions,
        trials: best.trials,
      });
    }
  }

  // Group leaders
  const globalRows = rows.filter((r) => r.globalAvgRate !== null && r.globalAvgRate > 0);
  globalRows.sort((a, b) => (b.globalAvgRate ?? 0) - (a.globalAvgRate ?? 0));
  const globalLeader = globalRows[0]
    ? {
        id: globalRows[0].id,
        slug: globalRows[0].slug,
        name: globalRows[0].name,
        rate: globalRows[0].globalAvgRate ?? 0,
      }
    : null;

  const domesticRows = rows.filter((r) => r.domesticAvgRate !== null && r.domesticAvgRate > 0);
  domesticRows.sort((a, b) => (b.domesticAvgRate ?? 0) - (a.domesticAvgRate ?? 0));
  const domesticLeader = domesticRows[0]
    ? {
        id: domesticRows[0].id,
        slug: domesticRows[0].slug,
        name: domesticRows[0].name,
        rate: domesticRows[0].domesticAvgRate ?? 0,
      }
    : null;

  const top1Disagreement =
    globalLeader !== null && domesticLeader !== null && globalLeader.id !== domesticLeader.id;

  const comparable = rows.filter((r) => r.globalAvgRate !== null && r.domesticAvgRate !== null);
  const sortedByGap = [...comparable].sort((a, b) => Math.abs(b.gapPctPoints) - Math.abs(a.gapPctPoints));
  const biggestGapBrand = sortedByGap[0]
    ? {
        id: sortedByGap[0].id,
        slug: sortedByGap[0].slug,
        name: sortedByGap[0].name,
        gapPctPoints: sortedByGap[0].gapPctPoints,
      }
    : null;

  // Derived Split Score (0..100): combines avg top-5 |gap|, max spread, and top-1 disagreement bonus
  const top5 = comparable.slice(0, 5);
  const avgAbsGap = avg(top5.map((r) => Math.abs(r.gapPctPoints))) ?? 0;
  const maxSpread = top5.reduce((m, r) => Math.max(m, r.maxSpreadPctPoints), 0);
  const uniqueLeaders = new Set(modelLeaders.map((l) => l.brandId)).size;
  const leaderRatio = modelLeaders.length > 1 ? (uniqueLeaders - 1) / (modelLeaders.length - 1) : 0;
  const rawScore = avgAbsGap * 2.0 + (top1Disagreement ? 22 : 0) + leaderRatio * 20 + maxSpread * 0.25;
  const splitScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  let verdict: SplitAnalysis["verdict"] = "consensus";
  let verdictLabel = "AI 추천 합의";
  if (splitScore >= 60) {
    verdict = "high_split";
    verdictLabel = "강한 AI 편향";
  } else if (splitScore >= 32) {
    verdict = "moderate_split";
    verdictLabel = "부분 의견 갈림";
  }

  let summaryText = `${matrix.category.name_ko} 분야에서 AI 모델별 언급률을 비교한 결과입니다.`;
  if (!globalLeader || !domesticLeader || !comparable.length) {
    verdictLabel = "비교 자료 부족";
    summaryText = "두 그룹 모두에 언급 자료가 있어야 차이를 계산할 수 있습니다.";
  } else if (top1Disagreement && globalLeader && domesticLeader) {
    summaryText = `글로벌 AI 1위는 ${globalLeader.name}(${Math.round(globalLeader.rate * 100)}%)이지만, 국내 포털 AI 1위는 ${domesticLeader.name}(${Math.round(domesticLeader.rate * 100)}%)로 1위가 엇갈립니다.`;
  } else if (globalLeader && biggestGapBrand && Math.abs(biggestGapBrand.gapPctPoints) >= 12) {
    const dir = biggestGapBrand.gapPctPoints > 0 ? "글로벌 AI가 더 높게" : "국내 포털 AI가 더 높게";
    summaryText = `1위는 ${globalLeader.name}로 같지만, ${biggestGapBrand.name}에서 ${dir} 언급하는 격차(${Math.abs(biggestGapBrand.gapPctPoints).toFixed(1)}%p)가 나타났습니다.`;
  } else if (globalLeader) {
    summaryText = `주요 AI 모델이 대체로 ${globalLeader.name}(${Math.round(globalLeader.rate * 100)}%)를 최상위로 추천하며 합의도가 높습니다.`;
  }


  return {
    splitScore,
    verdict,
    verdictLabel,
    summaryText,
    top1Disagreement,
    globalLeader,
    domesticLeader,
    biggestGapBrand,
    surfaces: surfacesWithGroup,
    modelLeaders,
    rows,
  };
}

export function analyzeCitationProfile(
  citations: CategoryCitationsResponse,
  modelNameMap: Record<string, string> = {}
): CitationProfile {
  const modelIds = citations.answers.map((a) => a.model_id);
  const models: CitationModelBreakdown[] = modelIds.map((model_id) => {
    const segments = citations.types
      .map((t) => {
        const entry = t.by_model.find((b) => b.model_id === model_id);
        return {
          type: t.type,
          label: CITATION_TYPE_LABELS[t.type] ?? t.type,
          responses: entry?.responses ?? 0,
          sharePct: 0,
        };
      })
      .filter((s) => s.responses > 0);

    const totalResponses = citations.answers.find((a) => a.model_id === model_id)?.answers ?? 0;
    const withPct = segments
      .map((s) => ({
        ...s,
        sharePct: totalResponses > 0 ? Number(((s.responses / totalResponses) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.responses - a.responses);

    const top = withPct[0] ?? null;
    return {
      model_id,
      model_name: modelNameMap[model_id] ?? model_id,
      totalResponses,
      dominantType: top?.type ?? null,
      dominantLabel: top?.label ?? "데이터 없음",
      dominantSharePct: top?.sharePct ?? 0,
      segments: withPct,
    };
  });

  const topDomains = [...citations.domains].sort((a, b) => b.responses - a.responses).slice(0, 15);
  return { models, topDomains };
}

export function buildCategoryQuiz(
  categoryName: string,
  rankings: CategoryRankingsResponse | null,
  split: SplitAnalysis | null
): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  if (!split || split.rows.length < 3) return questions;

  // Q1: Overall GenRank #1
  const ranked = rankings?.rankings?.slice(0, 4) ?? [];
  if (ranked.length >= 3) {
    const top1 = ranked[0];
    questions.push({
      id: "overall-top1",
      kind: "overall_top1",
      prompt: `「${categoryName}」 분야에서 이번 주 GenRank 종합 1위는?`,
      subtitle: "ChatGPT·Claude·Gemini·네이버 AI 등 전체 가중 종합 순위",
      options: ranked.map((r) => ({ id: r.id, name: r.name, detail: "후보 브랜드" })),
      correctId: top1.id,
      explanation: `종합 1위는 ${top1.name} (점수 ${top1.score.toFixed(1)})입니다.`,
      comparisonBars: ranked.map((r) => ({
        label: r.name,
        valuePct: r.score,
        group: "global",
      })),
    });
  }

  // Q2: Domestic AI (Naver) #1 vs others
  const naverLeader = split.modelLeaders.find((m) => {
    if (m.group !== "domestic") return false;
    return split.rows.filter((row) => row.cells.some((c) =>
      c.model_id === m.model_id && c.trials > 0 && c.rate === m.rate
    )).length === 1;
  });
  if (naverLeader) {
    const candidates = split.rows.slice(0, 4);
    const ensureIn = candidates.some((c) => c.id === naverLeader.brandId);
    const optionRows = ensureIn
      ? candidates
      : [...candidates.slice(0, 3), split.rows.find((r) => r.id === naverLeader.brandId)!];
    questions.push({
      id: "domestic-top1",
      kind: "model_top1",
      prompt: `${naverLeader.name}가 가장 자주 추천한 1위 브랜드는?`,
      subtitle: "표에 포함된 브랜드 중 최근 4주 언급률 기준",
      options: optionRows.map((r) => ({ id: r.id, name: r.name, detail: "후보 브랜드" })),
      correctId: naverLeader.brandId,
      explanation: `${naverLeader.name}에서는 ${naverLeader.brandName}가 ${Math.round(naverLeader.rate * 100)}% (${naverLeader.mentions}/${naverLeader.trials})로 1위입니다.`,
      comparisonBars: optionRows.map((r) => {
        const c = r.cells.find((x) => x.model_id === naverLeader.model_id);
        return {
          label: r.name,
          valuePct: Math.round((c?.rate ?? 0) * 100),
          group: naverLeader.group,
        };
      }),
    });
  }

  // Q3: Biggest Global vs Domestic gap
  const gapSorted = split.rows.filter((r) => r.globalAvgRate !== null && r.domesticAvgRate !== null).sort((a, b) => Math.abs(b.gapPctPoints) - Math.abs(a.gapPctPoints));
  if (gapSorted.length >= 3 && Math.abs(gapSorted[0].gapPctPoints) > Math.abs(gapSorted[1].gapPctPoints)) {
    const pick = gapSorted.slice(0, 4);
    const topGap = pick[0];
    const dir = topGap.gapPctPoints >= 0 ? "글로벌 AI가 더 우세" : "국내 포털 AI가 더 우세";
    questions.push({
      id: "biggest-gap",
      kind: "biggest_gap",
      prompt: "글로벌 AI와 국내 포털 AI의 추천 격차가 가장 큰 브랜드는?",
      subtitle: "글로벌 평균 언급률과 국내 포털 평균 언급률의 절대 차이(%p) 기준",
      options: pick.map((r) => ({ id: r.id, name: r.name, detail: "후보 브랜드" })),
      correctId: topGap.id,
      explanation: `${topGap.name}의 격차가 ${Math.abs(topGap.gapPctPoints).toFixed(1)}%p (${dir})로 가장 큽니다.`,
      comparisonBars: pick.map((r) => ({
        label: r.name,
        valuePct: Math.abs(r.gapPctPoints),
        group: r.gapPctPoints >= 0 ? "global" : "domestic",
      })),
    });
  }

  return questions.map((q) => ({ ...q, options: shuffleOptions(q.options) }));
}

export function shuffleOptions<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
