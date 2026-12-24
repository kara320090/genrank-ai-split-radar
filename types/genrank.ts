export type GeoMode = "city" | "metro" | "country";

export type CitationType =
  | "portal"
  | "social"
  | "community"
  | "directory"
  | "shopping"
  | "media"
  | "reference"
  | "public"
  | "other";

export interface GenRankMeta {
  api_version: string;
  language: "ko" | "en";
  scope: "national" | "regional";
  region_id: string | null;
  methodology_version: string | null;
  week_start: string | null;
  measured_at: string | null;
  generated_at: string;
}

export interface GenRankErrorBody {
  error: string;
  code: string;
}

export interface GenRankRedirectBody {
  error: string;
  code: "MOVED_PERMANENTLY";
  redirected_to: {
    id: string;
    slug: string | null;
  };
}

export interface CategoryRef {
  key: string;
  name_ko: string;
  name_en: string;
  level: number;
  geo_mode: GeoMode;
}

export interface CategoryLeader {
  id: string;
  slug: string;
  name: string;
  score: number;
}

export interface CategorySummary extends CategoryRef {
  parent_key: string | null;
  questions: number;
  regional_questions: number;
  brands: number;
  leaders: CategoryLeader[];
  match?: {
    kind: "exact" | "name" | "question";
    score: number;
  };
}

export interface CategoriesResponse {
  meta: GenRankMeta;
  total: number;
  categories: CategorySummary[];
}

export interface RankingItem {
  id: string;
  slug: string;
  name: string;
  rank: number;
  score: number;
  previous_rank: number | null;
}

export interface CategoryRankingsResponse {
  meta: GenRankMeta;
  category: CategoryRef;
  week_start: string;
  previous_week: string | null;
  methodology_version: string;
  total: number;
  offset: number;
  rankings: RankingItem[];
}

export interface MatrixSurface {
  model_id: string;
  name: string;
  role: "scored" | "observed";
  weight: number;
}

export interface MatrixCell {
  model_id: string;
  trials: number;
  mentions: number;
}

export interface MatrixRow {
  id: string;
  slug: string;
  name: string;
  rank: number | null;
  pinned: boolean;
  cells: MatrixCell[];
  total: {
    trials: number;
    mentions: number;
  };
}

export interface CategoryMatrixResponse {
  meta: GenRankMeta;
  category: CategoryRef;
  window: {
    from_week: string;
    to_week: string;
  };
  surfaces: MatrixSurface[];
  rows: MatrixRow[];
}

export interface HistoryWeek {
  week_start: string;
  methodology_version: string;
}

export interface HistoryEntity {
  id: string;
  slug: string;
  name: string;
  current_rank: number | null;
}

export interface HistoryPoint {
  week_start: string;
  entity_id: string;
  rank: number | null;
  score: number;
}

export interface CategoryHistoryResponse {
  meta: GenRankMeta;
  category: CategoryRef;
  weeks: HistoryWeek[];
  entities: HistoryEntity[];
  points: HistoryPoint[];
}

export interface CitationAnswerStat {
  model_id: string;
  asked: number;
  answers: number;
  cited_answers: number;
}

export interface CitationByModel {
  model_id: string;
  responses: number;
  questions: number;
  answers: number;
}

export interface CitationTypeStat {
  type: CitationType;
  by_model: CitationByModel[];
}

export interface CitationUrl {
  url: string;
  title: string;
  responses: number;
}

export interface CitationDomain {
  domain: string;
  type: CitationType;
  responses: number;
  questions: number;
  models: number;
  by_model: CitationByModel[];
  urls: CitationUrl[];
}

export interface CategoryCitationsResponse {
  meta: GenRankMeta;
  category: CategoryRef;
  week_start: string | null;
  weeks: string[];
  answers: CitationAnswerStat[];
  types: CitationTypeStat[];
  domains: CitationDomain[];
}

export interface EntityScoreSummary {
  inclusion_rate_4w: number;
  trials_4w: number;
  mentions_4w: number;
  questions: number;
}

export interface EntitySearchItem {
  id: string;
  slug: string;
  name: string;
  type: string;
  aliases: string[];
  website: string | null;
  region_id: string | null;
  parent_entity_id: string | null;
  categories: CategoryRef[];
  score_summary: EntityScoreSummary;
  match: {
    kind: string;
    score: number;
  };
}

export interface EntitySearchResponse {
  meta: GenRankMeta;
  entities: EntitySearchItem[];
}

export interface EntityModelQuestionStat {
  model_id: string;
  trials: number;
  mentions: number;
  mean_rank: number | null;
  cited: number | null;
}

export interface EntityQuestionStat {
  slug: string;
  text: string;
  status: "active" | "retired";
  from_week: string;
  to_week: string;
  inclusion_rate_4w: number;
  mean_rank: number | null;
  models: EntityModelQuestionStat[];
}

export interface EntityCoMention {
  id: string;
  slug: string;
  name: string;
  answers: number;
  questions: number;
  surfaces: number;
}

export interface EntitySourceDomain {
  domain: string;
  type: CitationType;
  answers: number;
  questions: number;
  surfaces: number;
}

export interface EntityTrendCategory {
  category: CategoryRef;
  points: {
    week_start: string;
    methodology_version: string;
    rank: number | null;
    total: number;
  }[];
}

export interface EntityCategoryRank extends CategoryRef {
  rank: number | null;
  total: number;
  score: number;
  mentions_4w: number;
  questions: number;
}

export interface RunInfo {
  id: string;
  week_start: string;
  scope: "national" | "regional";
  language: "ko" | "en";
  trigger_type: string;
  status: "running" | "completed" | "failed";
  questions_total: number;
  questions_completed: number;
  started_at: string;
  completed_at: string | null;
  routes?: {
    batch?: number;
    direct?: number;
    openrouter?: number;
  };
}

export interface RunsResponse {
  meta: GenRankMeta;
  runs: RunInfo[];
}

export interface ModelInfo {
  model_id: string;
  name: string;
  provider: string;
  weight: number;
  effective_from: string;
  web_search: boolean;
  collection: "api" | "serp";
}

export interface ModelsResponse {
  meta: GenRankMeta;
  models: ModelInfo[];
  retired: {
    model_id: string;
    name: string;
    provider: string;
    retired_at: string;
  }[];
}

export interface EntityOverviewResponse {
  meta: GenRankMeta;
  entity: {
    id: string;
    slug: string;
    name: string;
    type: string;
    aliases: string[];
    website: string | null;
    region_id: string | null;
    parent_entity_id: string | null;
    categories: CategoryRef[];
    description: string | null;
    region: {
      id: string;
      slug: string;
      level: "sido" | "sigungu" | "district";
      parent_id: string | null;
      name_ko: string;
      name_en: string;
    } | null;
    parent: {
      id: string;
      slug: string;
      name: string;
    } | null;
    score_summary: EntityScoreSummary;
  };
  categories: EntityCategoryRank[];
  questions: EntityQuestionStat[];
  co_mentions: EntityCoMention[];
  sources: EntitySourceDomain[];
  regions: {
    region_id: string;
    region_slug: string;
    category_key: string;
    question_id: string;
    rank: number | null;
    score: number;
    week_start: string;
  }[];
  trend: EntityTrendCategory[];
  runs: RunInfo[];
  partial: string[];
}

export interface QuotaInfo {
  limit?: number;
  remaining?: number;
  dayLimit?: number;
  dayRemaining?: number;
  monthLimit?: number;
  monthRemaining?: number;
}

export interface ApiEnvelope<T> {
  mode: "live" | "demo";
  stale: boolean;
  cached: boolean;
  fetchedAt: string;
  quota?: QuotaInfo;
  data: T;
}

export type SurfaceGroup = "global" | "domestic" | "other";

export interface SplitBrandRow {
  id: string;
  slug: string;
  name: string;
  rank: number | null;
  previousRank: number | null;
  score: number | null;
  totalMentions: number;
  totalTrials: number;
  overallRate: number;
  globalAvgRate: number | null;
  domesticAvgRate: number | null;
  gapPctPoints: number;
  maxSpreadPctPoints: number;
  cells: {
    model_id: string;
    name: string;
    group: SurfaceGroup;
    mentions: number;
    trials: number;
    rate: number;
  }[];
}

export interface ModelLeaderCard {
  model_id: string;
  name: string;
  group: SurfaceGroup;
  weight: number;
  brandId: string;
  brandSlug: string;
  brandName: string;
  rate: number;
  mentions: number;
  trials: number;
}

export interface SplitAnalysis {
  splitScore: number;
  verdict: "high_split" | "moderate_split" | "consensus";
  verdictLabel: string;
  summaryText: string;
  top1Disagreement: boolean;
  globalLeader: {
    id: string;
    slug: string;
    name: string;
    rate: number;
  } | null;
  domesticLeader: {
    id: string;
    slug: string;
    name: string;
    rate: number;
  } | null;
  biggestGapBrand: {
    id: string;
    slug: string;
    name: string;
    gapPctPoints: number;
  } | null;
  surfaces: (MatrixSurface & { group: SurfaceGroup })[];
  modelLeaders: ModelLeaderCard[];
  rows: SplitBrandRow[];
}

export interface CitationModelBreakdown {
  model_id: string;
  model_name: string;
  totalResponses: number;
  dominantType: CitationType | null;
  dominantLabel: string;
  dominantSharePct: number;
  segments: {
    type: CitationType;
    label: string;
    responses: number;
    sharePct: number;
  }[];
}

export interface CitationProfile {
  models: CitationModelBreakdown[];
  topDomains: CitationDomain[];
}

export interface QuizQuestion {
  id: string;
  kind: "overall_top1" | "model_top1" | "biggest_gap";
  prompt: string;
  subtitle: string;
  options: {
    id: string;
    name: string;
    detail: string;
  }[];
  correctId: string;
  explanation: string;
  comparisonBars: {
    label: string;
    valuePct: number;
    group: SurfaceGroup;
  }[];
}

export interface CategoryBundle {
  category: CategoryRef;
  rankings: CategoryRankingsResponse | null;
  matrix: CategoryMatrixResponse | null;
  history: CategoryHistoryResponse | null;
  citations: CategoryCitationsResponse | null;
  splitAnalysis: SplitAnalysis | null;
  citationProfile: CitationProfile | null;
  quizQuestions: QuizQuestion[];
  warnings: string[];
}

export interface BootstrapPayload {
  models: ModelsResponse;
  runs: RunsResponse;
  categories: CategoriesResponse;
}

export interface CategoryQuestionItem {
  id: string;
  slug: string;
  text: string;
  intent: "best" | "compare" | "choose" | "transactional" | string;
  topic: string | null;
  region_id: string | null;
  status: "active" | "retired";
  retired_at: string | null;
  replaced_by: string | null;
  first_measured_week: string | null;
  weeks_measured: number;
  gate?: {
    published: boolean;
    entities: number;
    models_agreeing: number;
    weeks: number;
  };
}

export interface CategoryQuestionsResponse {
  meta: GenRankMeta;
  category: CategoryRef;
  questions: CategoryQuestionItem[];
  total: number;
}

export interface QuestionResultModel {
  model_id: string;
  name: string;
  provider: string;
  weight: number;
  web_search: boolean;
  collection: "api" | "serp";
}

export interface QuestionResultEntity {
  id: string;
  slug: string;
  name: string;
  rank: number | null;
  role: string;
}

export interface QuestionResultCitation {
  url: string;
  domain: string;
  title: string;
  type: CitationType | string | null;
}

export interface QuestionResultResponseItem {
  model_id: string;
  measured_at: string;
  week_start: string;
  route: string;
  search_location: string | null;
  response_text: string;
  entities: QuestionResultEntity[];
  citations: QuestionResultCitation[];
  status: "ok" | "empty" | "failed";
}

export interface QuestionResultCell4w {
  model_id: string;
  trials: number;
  mentions: number;
  mean_rank: number | null;
  cited: number | null;
  entity_id: string;
}

export interface QuestionResultsResponse {
  meta?: GenRankMeta;
  question: {
    id: string;
    slug: string;
    text: string;
    status: "active" | "retired";
    replaced_by: string | null;
    region_id: string | null;
    intent: string | null;
    topic: string | null;
    categories: string[];
  };
  week_start: string;
  methodology_version: string | null;
  models: QuestionResultModel[];
  responses: QuestionResultResponseItem[];
  cells_4w: {
    from_week: string;
    to_week: string;
    cells: QuestionResultCell4w[];
  } | null;
  entities: {
    id: string;
    slug: string;
    name: string;
  }[];
}

export interface BulkResultsResponse {
  meta: GenRankMeta;
  results: QuestionResultsResponse[];
  missing: string[];
  unchanged: string[];
}

export interface QuestionHistoryPoint {
  week_start: string;
  entity_id: string;
  model_id: string | null;
  mentioned: boolean;
  rank: number | null;
}

export interface QuestionHistoryResponse {
  meta: GenRankMeta;
  question: {
    slug: string;
    status: "active" | "retired";
  };
  entities: {
    id: string;
    slug: string;
    name: string;
  }[];
  points: QuestionHistoryPoint[];
}
