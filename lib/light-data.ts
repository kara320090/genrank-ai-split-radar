import { unstable_cache } from "next/cache";
import { getSharedGenRankClient } from "@/lib/genrank-client";
import {
  analyzeLightingAnswers,
  DESK_LAMP_QUESTION_SLUG,
  LIGHTING_CATEGORY_KEY,
  resolveLampSpec,
  type LampSpec,
  type LightingAnswerAudit,
} from "@/lib/light";
import { getEntityOverviewCached, periodLabel } from "@/lib/site";
import type {
  CategoryQuestionItem,
  EntityOverviewResponse,
  MatrixSurface,
  QuestionResultsResponse,
} from "@/types/genrank";

export interface LampModelMention {
  modelId: string;
  mentions: number;
  trials: number;
}

export interface LampEntry {
  id: string;
  slug: string;
  name: string;
  rank: number | null;
  previousRank: number | null;
  score: number | null;
  mentions4w: number;
  trials4w: number;
  fromDeskQuestion: boolean;
  deskQuestionMentions: number;
  spec: LampSpec;
  byModel: LampModelMention[];
}

export interface QuestionSummary {
  slug: string;
  text: string;
  intent: string;
  weeksMeasured: number;
  answerCount: number;
  hasKsCount: number;
  hasGlareCount: number;
  hasLuxNumberCount: number;
  hasKelvinNumberCount: number;
  topEntities: { slug: string; name: string; count: number }[];
}

export interface DeskQuestionSnippet {
  modelId: string;
  modelName: string;
  measuredAt: string;
  hasKs: boolean;
  hasGlare3to1: boolean;
  hasLuxNumber: boolean;
  hasKelvinNumber: boolean;
  snippet: string;
  citedCount: number;
}

export interface LightBundle {
  categoryKey: string;
  categoryName: string;
  weekStart: string;
  previousWeek: string | null;
  periodText: string;
  window: { from_week: string; to_week: string };
  totalBrands: number;
  fetchedAt: string;
  stale: boolean;
  cached: boolean;
  runsCount: number;
  surfaces: MatrixSurface[];
  lamps: LampEntry[];
  questions: QuestionSummary[];
  deskQuestionText: string;
  deskQuestionSnippets: DeskQuestionSnippet[];
  audit: LightingAnswerAudit;
  warnings: string[];
}

function makeSnippet(text: string, max = 180): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  return flat.slice(0, max - 1).trimEnd() + "…";
}

function normalizeModelName(modelId: string, models: { model_id: string; name: string }[]): string {
  const found = models.find((m) => m.model_id === modelId);
  if (found) return found.name;
  const map: Record<string, string> = {
    chatgpt: "ChatGPT",
    openai: "ChatGPT",
    gpt: "ChatGPT",
    claude: "Claude",
    gemini: "Gemini",
    google_aio: "Google AI Overviews",
    naver_ai_briefing: "Naver AI 브리핑",
    naver_cue: "Naver AI 탭",
    perplexity: "Perplexity",
  };
  return map[modelId] ?? modelId;
}

async function fetchLightBundleRaw(): Promise<LightBundle> {
  const client = getSharedGenRankClient();
  const warnings: string[] = [];

  const [runsEnv, rankingsEnv, questionsEnv, matrixEnv] = await Promise.all([
    client.getRuns("ko", 4),
    client.getCategoryRankings(LIGHTING_CATEGORY_KEY, "ko", 20),
    client.getCategoryQuestions(LIGHTING_CATEGORY_KEY, "ko", 30),
    client.getCategoryMatrix(LIGHTING_CATEGORY_KEY, "ko", 15),
  ]);

  const rankings = rankingsEnv.data;
  const questionsData = questionsEnv.data;
  const matrix = matrixEnv.data;
  const runs = runsEnv.data.runs ?? [];

  const activeQuestions: CategoryQuestionItem[] = (questionsData.questions ?? []).filter(
    (q) => q.status === "active",
  );
  const questionSlugs = activeQuestions.map((q) => q.slug);

  let results: QuestionResultsResponse[] = [];
  if (questionSlugs.length > 0) {
    try {
      const bulkEnv = await client.getBulkQuestionResults(questionSlugs, "ko");
      results = bulkEnv.data.results ?? [];
      if (bulkEnv.data.missing?.length) {
        warnings.push(`일부 질문(${bulkEnv.data.missing.length}건)의 이번 주 응답이 아직 준비되지 않았습니다.`);
      }
    } catch {
      warnings.push("질문별 AI 응답 원문을 불러오지 못해 순위 데이터만 표시합니다.");
    }
  }

  const audit = analyzeLightingAnswers(results);

  // 질문별 요약
  const deskResult = results.find((r) => r.question.slug === DESK_LAMP_QUESTION_SLUG);
  const deskMentionMap = new Map<string, { id: string; slug: string; name: string; count: number }>();

  const questionSummaries: QuestionSummary[] = activeQuestions.map((q) => {
    const res = results.find((r) => r.question.slug === q.slug);
    const okResponses = (res?.responses ?? []).filter((r) => r.status === "ok" && r.response_text);
    const oneAudit = res ? analyzeLightingAnswers([res]) : null;
    const entityCounts = new Map<string, { slug: string; name: string; count: number }>();
    for (const r of okResponses) {
      for (const e of r.entities ?? []) {
        const prev = entityCounts.get(e.slug);
        if (prev) prev.count += 1;
        else entityCounts.set(e.slug, { slug: e.slug, name: e.name, count: 1 });
        if (q.slug === DESK_LAMP_QUESTION_SLUG) {
          const dm = deskMentionMap.get(e.slug);
          if (dm) dm.count += 1;
          else deskMentionMap.set(e.slug, { id: e.id, slug: e.slug, name: e.name, count: 1 });
        }
      }
    }
    const topEntities = Array.from(entityCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    return {
      slug: q.slug,
      text: q.text,
      intent: q.intent,
      weeksMeasured: q.weeks_measured,
      answerCount: okResponses.length,
      hasKsCount: oneAudit?.allQuestionsKsCount ?? 0,
      hasGlareCount: oneAudit?.allQuestionsGlareCount ?? 0,
      hasLuxNumberCount: oneAudit?.allQuestionsLuxNumberCount ?? 0,
      hasKelvinNumberCount:
        q.slug === DESK_LAMP_QUESTION_SLUG
          ? oneAudit?.deskLampKelvinNumberCount ?? 0
          : okResponses.filter((r) => /([2-7]\d{3})\s*(?:K|켈빈)/i.test(r.response_text)).length,
      topEntities,
    };
  });

  // 책상 스탠드 질문 모델별 스니펫
  const deskQuestionSnippets: DeskQuestionSnippet[] = (deskResult?.responses ?? [])
    .filter((r) => r.status === "ok" && r.response_text)
    .map((r) => {
      const finding = audit.deskLampModelFindings.find((f) => f.modelId === r.model_id);
      return {
        modelId: r.model_id,
        modelName: normalizeModelName(r.model_id, deskResult?.models ?? []),
        measuredAt: r.measured_at,
        hasKs: finding?.hasKs ?? false,
        hasGlare3to1: finding?.hasGlare3to1 ?? false,
        hasLuxNumber: finding?.hasLuxNumber ?? false,
        hasKelvinNumber: finding?.hasKelvinNumber ?? false,
        snippet: makeSnippet(r.response_text, 170),
        citedCount: r.citations?.length ?? 0,
      };
    });

  // 매트릭스 맵
  const matrixBySlug = new Map(matrix.rows.map((row) => [row.slug, row]));
  const lampMap = new Map<string, LampEntry>();

  // 1) 책상 스탠드 질문에 실제 언급된 제품 우선 추가 (학습용 스탠드 바로 고를 수 있도록)
  const deskEntitiesSorted = Array.from(deskMentionMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
  for (const e of deskEntitiesSorted) {
    const rankItem = rankings.rankings.find((r) => r.slug === e.slug);
    const mRow = matrixBySlug.get(e.slug);
    lampMap.set(e.slug, {
      id: e.id,
      slug: e.slug,
      name: e.name,
      rank: rankItem?.rank ?? null,
      previousRank: rankItem?.previous_rank ?? null,
      score: rankItem?.score ?? null,
      mentions4w: mRow?.total.mentions ?? e.count,
      trials4w: mRow?.total.trials ?? Math.max(e.count, deskQuestionSnippets.length),
      fromDeskQuestion: true,
      deskQuestionMentions: e.count,
      spec: resolveLampSpec(e.name, e.slug),
      byModel: (mRow?.cells ?? []).map((c) => ({
        modelId: c.model_id,
        mentions: c.mentions,
        trials: c.trials,
      })),
    });
  }

  // 2) 카테고리 상위 브랜드 병합 (최대 16개)
  for (const r of rankings.rankings) {
    if (lampMap.has(r.slug)) continue;
    const mRow = matrixBySlug.get(r.slug);
    lampMap.set(r.slug, {
      id: r.id,
      slug: r.slug,
      name: r.name,
      rank: r.rank,
      previousRank: r.previous_rank,
      score: r.score,
      mentions4w: mRow?.total.mentions ?? 0,
      trials4w: mRow?.total.trials ?? 0,
      fromDeskQuestion: false,
      deskQuestionMentions: deskMentionMap.get(r.slug)?.count ?? 0,
      spec: resolveLampSpec(r.name, r.slug),
      byModel: (mRow?.cells ?? []).map((c) => ({
        modelId: c.model_id,
        mentions: c.mentions,
        trials: c.trials,
      })),
    });
    if (lampMap.size >= 16) break;
  }

  const lamps = Array.from(lampMap.values()).sort((a, b) => {
    // 광학 학습/탁상 스탠드 우선, 그 다음 책상 질문 언급 수, 그 다음 카테고리 순위
    const aIsDesk = a.fromDeskQuestion && a.spec.form === "desk" ? 1 : 0;
    const bIsDesk = b.fromDeskQuestion && b.spec.form === "desk" ? 1 : 0;
    if (aIsDesk !== bIsDesk) return bIsDesk - aIsDesk;
    if (a.fromDeskQuestion !== b.fromDeskQuestion) return a.fromDeskQuestion ? -1 : 1;
    if (a.rank !== null && b.rank !== null) return a.rank - b.rank;
    return (b.score ?? 0) - (a.score ?? 0);
  });

  const window = matrix.window ?? { from_week: rankings.week_start, to_week: rankings.week_start };

  return {
    categoryKey: LIGHTING_CATEGORY_KEY,
    categoryName: rankings.category?.name_ko ?? "조명",
    weekStart: rankings.week_start,
    previousWeek: rankings.previous_week,
    periodText: periodLabel(window),
    window,
    totalBrands: rankings.total,
    fetchedAt: rankingsEnv.fetchedAt,
    stale: rankingsEnv.stale || matrixEnv.stale,
    cached: rankingsEnv.cached,
    runsCount: runs.length,
    surfaces: matrix.surfaces ?? [],
    lamps,
    questions: questionSummaries,
    deskQuestionText: deskResult?.question.text ?? "눈 안 아픈 공부용 스탠드 추천해 줘",
    deskQuestionSnippets,
    audit,
    warnings,
  };
}

export const loadLightBundle = unstable_cache(fetchLightBundleRaw, ["light-bundle-v1", "live"], {
  revalidate: 21600,
});

export interface LampDetailData {
  lamp: LampEntry;
  bundle: LightBundle;
  overview: EntityOverviewResponse | null;
  overviewError: boolean;
}

export async function loadLampDetail(rawSlug: string): Promise<LampDetailData | null> {
  const slug = decodeURIComponent(rawSlug).trim();
  if (!slug) return null;

  const bundle = await loadLightBundle();
  const matched = bundle.lamps.find((l) => l.slug === slug || l.id === slug);

  let overview: EntityOverviewResponse | null = null;
  let overviewError = false;
  try {
    const env = await getEntityOverviewCached(matched?.slug ?? slug);
    overview = env.data;
  } catch {
    overviewError = true;
  }

  if (!matched && !overview) return null;

  const lamp: LampEntry = matched ?? {
    id: overview!.entity.id,
    slug: overview!.entity.slug,
    name: overview!.entity.name,
    rank: overview!.categories.find((c) => c.key === LIGHTING_CATEGORY_KEY)?.rank ?? null,
    previousRank: null,
    score: overview!.categories.find((c) => c.key === LIGHTING_CATEGORY_KEY)?.score ?? null,
    mentions4w: overview!.entity.score_summary.mentions_4w,
    trials4w: overview!.entity.score_summary.trials_4w,
    fromDeskQuestion: false,
    deskQuestionMentions: 0,
    spec: resolveLampSpec(overview!.entity.name, overview!.entity.slug),
    byModel: [],
  };

  return { lamp, bundle, overview, overviewError };
}

export const loadQuestionResultsCached = unstable_cache(
  async (slug: string) => {
    const env = await getSharedGenRankClient().getQuestionResults(slug, "ko");
    return {
      fetchedAt: env.fetchedAt,
      stale: env.stale,
      data: env.data,
    };
  },
  ["light-question-results-v1", "live"],
  { revalidate: 21600 },
);
