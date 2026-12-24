import { unstable_cache } from "next/cache";
import { getSharedGenRankClient } from "./genrank-client";
import { getEntityOverviewCached } from "./pages";
import { periodLabel } from "./proof";
import {
  HEARING_CATEGORY_KEY,
  PRIMARY_HEARING_QUESTION_SLUG,
  auditHearingResponses,
  type HearingAuditReport,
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
  period: string;
  stale: boolean;
  cached: boolean;
  fetchedAt: string;
  questions: CategoryQuestionItem[];
  audit: HearingAuditReport;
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

    let results: QuestionResultsResponse[] = [];
    let stale = runsEnv.stale || catQsEnv.stale || matrixEnv.stale;
    if (orderedSlugs.length > 0) {
      try {
        const bulkEnv = await client.getBulkQuestionResults(orderedSlugs, "ko");
        results = bulkEnv.data.results || [];
        stale = stale || bulkEnv.stale;
      } catch {
        const settled = await Promise.allSettled(
          orderedSlugs.map((slug) => client.getQuestionResults(slug, "ko")),
        );
        results = settled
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
      results[0]?.week_start ??
      matrixEnv.data.window?.to_week ??
      completedWeeks[0] ??
      "";
    const prevWeek = completedWeeks.find((w) => w < week) ?? null;

    let prevPrimaryAudit: HearingAuditReport | null = null;
    if (prevWeek && orderedSlugs[0]) {
      try {
        const prevEnv = await client.getQuestionResults(orderedSlugs[0], "ko", prevWeek);
        if ((prevEnv.data.responses || []).length > 0) {
          prevPrimaryAudit = auditHearingResponses([prevEnv.data]);
        }
      } catch {
        prevPrimaryAudit = null;
      }
    }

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

    const audit = auditHearingResponses(results);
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
      period,
      stale,
      cached: catQsEnv.cached && matrixEnv.cached,
      fetchedAt: catQsEnv.fetchedAt,
      questions: activeQuestions,
      audit,
      prevPrimaryAudit,
      brands,
    };
  },
  ["hearing-bundle-v1", "live"],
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
