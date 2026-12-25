import { unstable_cache } from "next/cache";
import { getSharedGenRankClient } from "./genrank-client";
import { getEntityOverviewCached, periodLabel } from "./site";
import {
  HEARING_CATEGORY_KEY,
  PRIMARY_HEARING_QUESTION_SLUG,
  auditHearingResponses,
  buildModelRiskRows,
  summarizeWeeklyAudit,
  type HearingAuditReport,
  type HearingWeeklyPoint,
  type ModelRiskRow,
} from "./hearing";
import type {
  CategoryQuestionItem,
  EntityOverviewResponse,
  QuestionResultsResponse,
} from "@/types/genrank";

export interface HearingBrandRow {
  id: string;
  slug: string;
  name: string;
  rank: number | null;
  overallRate: number;
  totalMentions: number;
  totalTrials: number;
  cells: Array<{
    modelId: string;
    name: string;
    mentions: number;
    trials: number;
    rate: number;
  }>;
}

export interface HearingBundle {
  categoryKey: string;
  categoryLabel: string;
  week: string;
  prevWeek: string | null;
  weeksAnalyzed: string[];
  period: string;
  stale: boolean;
  cached: boolean;
  fetchedAt: string;
  questions: CategoryQuestionItem[];
  audit: HearingAuditReport;
  audit4w: HearingAuditReport;
  weeklyTrend: HearingWeeklyPoint[];
  modelRiskRows: ModelRiskRow[];
  prevPrimaryAudit: HearingAuditReport | null;
  brands: HearingBrandRow[];
}

export const loadHearingBundle = unstable_cache(
  async (): Promise<HearingBundle> => {
    const client = getSharedGenRankClient();
    const [runsEnv, catQsEnv, matrixEnv] = await Promise.all([
      client.getRuns("ko", 4),
      client.getCategoryQuestions(HEARING_CATEGORY_KEY, "ko", 20),
      client.getCategoryMatrix(HEARING_CATEGORY_KEY, "ko", 15),
    ]);

    const activeQuestions = (catQsEnv.data.questions || []).filter(
      (q) => q.status === "active",
    );
    const orderedSlugs = activeQuestions
      .map((q) => q.slug)
      .sort((a, b) =>
        a === PRIMARY_HEARING_QUESTION_SLUG
          ? -1
          : b === PRIMARY_HEARING_QUESTION_SLUG
          ? 1
          : 0,
      );

    let latestResults: QuestionResultsResponse[] = [];
    let stale = runsEnv.stale || catQsEnv.stale || matrixEnv.stale;
    if (orderedSlugs.length > 0) {
      try {
        const bulkEnv = await client.getBulkQuestionResults(orderedSlugs, "ko");
        latestResults = bulkEnv.data.results || [];
        stale = stale || bulkEnv.stale;
      } catch {
        const settled = await Promise.allSettled(
          orderedSlugs.map((slug) => client.getQuestionResults(slug, "ko")),
        );
        latestResults = settled
          .filter(
            (r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof client.getQuestionResults>>> =>
              r.status === "fulfilled",
          )
          .map((r) => r.value.data);
      }
    }

    const completedWeeks = Array.from(
      new Set(
        (runsEnv.data.runs || [])
          .filter((r) => r.status === "completed")
          .map((r) => r.week_start),
      ),
    ).sort((a, b) => (a > b ? -1 : 1));

    const week =
      latestResults[0]?.week_start ??
      matrixEnv.data.window?.to_week ??
      completedWeeks[0] ??
      "";
    const priorWeeks = completedWeeks.filter((w) => w < week).slice(0, 3);
    const prevWeek = priorWeeks[0] ?? null;

    // Fetch up to 3 prior weeks for all active questions -> 4-week longitudinal audit (up to 96 answers)
    let priorResults: QuestionResultsResponse[] = [];
    if (priorWeeks.length > 0 && orderedSlugs.length > 0) {
      const jobs = priorWeeks.flatMap((w) =>
        orderedSlugs.map((slug) => client.getQuestionResults(slug, "ko", w)),
      );
      const settled = await Promise.allSettled(jobs);
      priorResults = settled
        .filter(
          (r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof client.getQuestionResults>>> =>
            r.status === "fulfilled",
        )
        .map((r) => r.value.data)
        .filter((d) => (d.responses || []).length > 0);
    }

    const allResults = [...latestResults, ...priorResults];
    const audit = auditHearingResponses(latestResults);
    const audit4w = auditHearingResponses(allResults);
    const weeklyTrend = summarizeWeeklyAudit(audit4w);
    const modelRiskRows = buildModelRiskRows(audit4w);
    const weeksAnalyzed = weeklyTrend.map((w) => w.weekStart);

    const prevPrimaryResults = priorResults.filter(
      (r) => r.week_start === prevWeek && r.question.slug === orderedSlugs[0],
    );
    const prevPrimaryAudit =
      prevPrimaryResults.length > 0 ? auditHearingResponses(prevPrimaryResults) : null;

    const surfaceById = new Map(
      (matrixEnv.data.surfaces || []).map((s) => [s.model_id, s.name]),
    );
    const brands: HearingBrandRow[] = (matrixEnv.data.rows || []).map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      rank: row.rank,
      overallRate: row.total.trials > 0 ? row.total.mentions / row.total.trials : 0,
      totalMentions: row.total.mentions,
      totalTrials: row.total.trials,
      cells: (row.cells || []).map((c) => ({
        modelId: c.model_id,
        name: surfaceById.get(c.model_id) ?? c.model_id,
        mentions: c.mentions,
        trials: c.trials,
        rate: c.trials > 0 ? c.mentions / c.trials : 0,
      })),
    }));

    const period = matrixEnv.data.window
      ? periodLabel(matrixEnv.data.window)
      : week
      ? `${week} 측정 주`
      : "최신 측정 주";

    return {
      categoryKey: HEARING_CATEGORY_KEY,
      categoryLabel: catQsEnv.data.category?.name_ko ?? "보청기",
      week,
      prevWeek,
      weeksAnalyzed,
      period,
      stale,
      cached: catQsEnv.cached && matrixEnv.cached,
      fetchedAt: catQsEnv.fetchedAt,
      questions: activeQuestions,
      audit,
      audit4w,
      weeklyTrend,
      modelRiskRows,
      prevPrimaryAudit,
      brands,
    };
  },
  ["hearing-bundle-v2", "live"],
  { revalidate: 21600 },
);

export interface HearingBrandDetail {
  bundle: HearingBundle;
  brand: HearingBrandRow;
  overview: EntityOverviewResponse;
  mentioningAnswers: HearingBundle["audit"]["answers"];
}

export async function loadHearingBrandDetail(
  rawSlug: string,
): Promise<HearingBrandDetail | null> {
  const decoded = (() => {
    try {
      return decodeURIComponent(rawSlug);
    } catch {
      return rawSlug;
    }
  })();

  const bundle = await loadHearingBundle();
  const brand = bundle.brands.find(
    (b) => b.slug === decoded || b.slug === rawSlug || b.id === decoded,
  );
  if (!brand) return null;

  const overviewEnv = await getEntityOverviewCached(brand.id);
  const mentioningAnswers = bundle.audit.answers.filter((a) =>
    a.entities.some((e) => e.id === brand.id || e.slug === brand.slug),
  );

  return {
    bundle,
    brand,
    overview: overviewEnv.data,
    mentioningAnswers,
  };
}
