import type {
  QuestionResultEntity,
  QuestionResultsResponse,
} from "@/types/genrank";

export type HearingMode = "normal" | "presbycusis" | "amplifier" | "fitted";
export type HearingLossLevel = "mild" | "moderate" | "severe";
export type AudioScenarioId = "dinner" | "tv-news" | "phone";

export const HEARING_CATEGORY_KEY = "products-health-hearing";
export const PRIMARY_HEARING_QUESTION_SLUG = "health-hearing-best-general-2";
export const NHIS_MAX_ONE_EAR_KRW = 1_310_000;
export const NHIS_GENERAL_ONE_EAR_KRW = 1_179_000;

export const AUDIOGRAM_FREQUENCIES = [250, 500, 1000, 2000, 4000, 8000] as const;
export type AudiogramFrequency = (typeof AUDIOGRAM_FREQUENCIES)[number];

export interface HearingModeMeta {
  id: HearingMode;
  label: string;
  shortLabel: string;
  summary: string;
  tone: "neutral" | "warn" | "bad" | "ok";
}

export const HEARING_MODES: HearingModeMeta[] = [
  {
    id: "normal",
    label: "정상 귀",
    shortLabel: "정상 귀",
    summary: "고주파 자음(ㅅ·ㅊ·ㅌ)과 모음이 고르게 들리는 기준 상태입니다.",
    tone: "neutral",
  },
  {
    id: "presbycusis",
    label: "부모님 귀 (고주파 난청)",
    shortLabel: "부모님 귀",
    summary: "말소리는 들리지만 2~8kHz 자음이 뭉개져 ‘사거리·식당·치과’가 흐려집니다.",
    tone: "warn",
  },
  {
    id: "amplifier",
    label: "AI 추천 공산품 음성증폭기",
    shortLabel: "음성증폭기",
    summary: "저주파 소음까지 무차별로 키워 귀가 먹먹하고 자음은 여전히 안 들립니다.",
    tone: "bad",
  },
  {
    id: "fitted",
    label: "맞춤 피팅 보청기",
    shortLabel: "맞춤 피팅",
    summary: "저주파 식당 소음은 억제하고 손실된 2~6kHz 자음 대역을 선택적으로 보완합니다.",
    tone: "ok",
  },
];

export const LOSS_LEVELS: Array<{ id: HearingLossLevel; label: string; db: string }> = [
  { id: "mild", label: "경도", db: "35dB" },
  { id: "moderate", label: "중등도", db: "55dB" },
  { id: "severe", label: "고도", db: "75dB" },
];

export const AUDIO_SCENARIOS: Array<{
  id: AudioScenarioId;
  label: string;
  file: string;
  transcript: string;
  highFreqWords: string[];
}> = [
  {
    id: "dinner",
    label: "식당 대화",
    file: "/audio/dinner-ko.mp3",
    transcript: "어머니, 오늘 저녁 일곱 시에 사거리 식당에서 봬요. 치과 예약도 꼭 챙기세요.",
    highFreqWords: ["일곱 시", "사거리", "식당", "치과", "챙기세요"],
  },
  {
    id: "tv-news",
    label: "TV 뉴스",
    file: "/audio/tv-news-ko.mp3",
    transcript: "내일 아침 서울 시내 기온은 영하 사 도까지 떨어지고, 초미세먼지가 짙겠습니다.",
    highFreqWords: ["서울 시내", "영하 사 도", "초미세먼지", "짙겠습니다"],
  },
  {
    id: "phone",
    label: "손주 전화",
    file: "/audio/phone-ko.mp3",
    transcript: "할아버지, 토요일에 치킨 사 들고 찾아뵐게요. 약 식후 삼십 분에 꼭 드세요.",
    highFreqWords: ["토요일", "치킨", "찾아뵐게요", "식후 삼십 분"],
  },
];

/**
 * 10-second dictation blanks targeting high-frequency Korean consonants (ㅅ·ㅊ·ㅌ)
 */
export interface DictationBlank {
  id: string;
  answer: string;
  choices: [string, string, string];
  hint: string;
}

export interface ScenarioQuiz {
  scenarioId: AudioScenarioId;
  parts: string[]; // length = blanks.length + 1
  blanks: DictationBlank[];
}

export const SCENARIO_QUIZZES: Record<AudioScenarioId, ScenarioQuiz> = {
  dinner: {
    scenarioId: "dinner",
    parts: ["어머니, 오늘 저녁 ", "에 ", "에서 봬요. ", " 예약도 꼭 챙기세요."],
    blanks: [
      { id: "time", answer: "일곱 시", choices: ["일곱 시", "이곱 시", "열 시"], hint: "ㅅ" },
      { id: "place", answer: "사거리 식당", choices: ["사거리 식당", "가게 앞 집", "삼거리 시장"], hint: "ㅅ" },
      { id: "clinic", answer: "치과", choices: ["치과", "이과", "피부과"], hint: "ㅊ" },
    ],
  },
  "tv-news": {
    scenarioId: "tv-news",
    parts: ["내일 아침 ", " 기온은 ", "까지 떨어지고, ", "가 짙겠습니다."],
    blanks: [
      { id: "city", answer: "서울 시내", choices: ["서울 시내", "겨울 비에", "서쪽 이내"], hint: "ㅅ" },
      { id: "temp", answer: "영하 사 도", choices: ["영하 사 도", "영상 가 도", "영하 팔 도"], hint: "ㅅ" },
      { id: "dust", answer: "초미세먼지", choices: ["초미세먼지", "오전 소나기", "조기 세탁기"], hint: "ㅊ·ㅅ" },
    ],
  },
  phone: {
    scenarioId: "phone",
    parts: ["할아버지, ", "에 ", " 사 들고 찾아뵐게요. 약 ", "에 꼭 드세요."],
    blanks: [
      { id: "day", answer: "토요일", choices: ["토요일", "모요일", "금요일"], hint: "ㅌ" },
      { id: "food", answer: "치킨", choices: ["치킨", "이빈", "쿠키"], hint: "ㅊ·ㅋ" },
      { id: "dose", answer: "식후 삼십 분", choices: ["식후 삼십 분", "식전 한 시간", "오후 단십 분"], hint: "ㅅ" },
    ],
  },
};

export interface DictationGrade {
  correct: number;
  total: number;
  missedWords: string[];
  details: Array<{ id: string; answer: string; picked: string; ok: boolean; hint: string }>;
}

export function gradeDictationQuiz(
  scenarioId: AudioScenarioId,
  picks: Record<string, string>,
): DictationGrade {
  const quiz = SCENARIO_QUIZZES[scenarioId];
  const details = quiz.blanks.map((b) => {
    const picked = picks[b.id] ?? "";
    const ok = picked === b.answer;
    return { id: b.id, answer: b.answer, picked, ok, hint: b.hint };
  });
  const correct = details.filter((d) => d.ok).length;
  return {
    correct,
    total: quiz.blanks.length,
    missedWords: details.filter((d) => !d.ok).map((d) => d.answer),
    details,
  };
}

export const ADAPTATION_MILESTONES = [
  { id: "w1", label: "1주차 · 조용한 집 대화", prompt: "울림·귀 먹먹함 확인" },
  { id: "w2", label: "2주차 · TV 뉴스 · 전화", prompt: "ㅅ·ㅊ·ㅌ 자음 또렷함 확인" },
  { id: "w4", label: "4주차 · 시끄러운 식당", prompt: "배경 소음 억제 재조정" },
] as const;

export type AdaptationRating = "clear" | "okay" | "refit";

/**
 * Korean speech banana guide (ISO 7029 / Korean audiometry approximate centers)
 */
export const SPEECH_CONSONANTS: Array<{
  label: string;
  freq: number;
  db: number;
  role: string;
}> = [
  { label: "ㅁ·ㅇ", freq: 300, db: 42, role: "저주파 공명음" },
  { label: "ㄴ·ㄹ", freq: 600, db: 45, role: "기본 모음·비음" },
  { label: "ㄱ·ㄷ", freq: 1500, db: 38, role: "중간 파열음" },
  { label: "ㅈ·ㅂ", freq: 2500, db: 34, role: "중고주파 자음" },
  { label: "ㅅ·ㅊ·ㅌ", freq: 5000, db: 28, role: "고주파 마찰·파찰음" },
];

export const THRESHOLD_DB_HL: Record<HearingLossLevel, Record<HearingMode, number[]>> = {
  mild: {
    normal: [10, 10, 10, 12, 15, 18],
    presbycusis: [12, 16, 22, 32, 42, 48],
    amplifier: [5, 10, 18, 30, 40, 46],
    fitted: [14, 15, 16, 18, 22, 26],
  },
  moderate: {
    normal: [10, 10, 10, 12, 15, 18],
    presbycusis: [16, 22, 32, 48, 62, 72],
    amplifier: [8, 16, 26, 44, 58, 68],
    fitted: [18, 19, 20, 22, 28, 34],
  },
  severe: {
    normal: [10, 10, 10, 12, 15, 18],
    presbycusis: [26, 36, 52, 68, 82, 92],
    amplifier: [16, 28, 44, 62, 78, 88],
    fitted: [24, 26, 30, 36, 42, 50],
  },
};

export interface FilterProfile {
  lowShelfDb: number;
  midPeakDb: number;
  highShelfDb: number;
  lowpassHz: number;
  noiseGain: number;
  clipDrive: number;
  masterGain: number;
}

export function getFilterProfile(mode: HearingMode, loss: HearingLossLevel): FilterProfile {
  if (mode === "normal") {
    return {
      lowShelfDb: 0,
      midPeakDb: 0,
      highShelfDb: 0,
      lowpassHz: 16000,
      noiseGain: 0.015,
      clipDrive: 0,
      masterGain: 1.0,
    };
  }
  const scale = loss === "mild" ? 0.65 : loss === "severe" ? 1.25 : 1.0;
  if (mode === "presbycusis") {
    return {
      lowShelfDb: 1.5,
      midPeakDb: -6 * scale,
      highShelfDb: Math.max(-36, -24 * scale),
      lowpassHz: loss === "mild" ? 2100 : loss === "severe" ? 950 : 1350,
      noiseGain: 0.04,
      clipDrive: 0,
      masterGain: 0.88,
    };
  }
  if (mode === "amplifier") {
    return {
      lowShelfDb: 10 * scale,
      midPeakDb: -2,
      highShelfDb: Math.max(-24, -15 * scale),
      lowpassHz: loss === "mild" ? 2600 : loss === "severe" ? 1450 : 1850,
      noiseGain: 0.14 * scale,
      clipDrive: 18,
      masterGain: 0.96,
    };
  }
  return {
    lowShelfDb: -8,
    midPeakDb: 5.5,
    highShelfDb: 6 * Math.min(1.15, scale),
    lowpassHz: 7800,
    noiseGain: 0.012,
    clipDrive: 0,
    masterGain: 0.98,
  };
}

export function getThresholdCurve(mode: HearingMode, loss: HearingLossLevel): number[] {
  return THRESHOLD_DB_HL[loss][mode];
}

// ---------------------------------------------------------------------------
// Real-time GenRank AI Answer Text Auditor (Latest Week + 4-Week Longitudinal)
// ---------------------------------------------------------------------------

export interface AnswerAuditFlags {
  mentionsHighFreq: boolean;
  mentionsNhisAmount: boolean;
  mentionsNhisGeneral: boolean;
  mentionsFitting: boolean;
  mixesPsapAmplifier: boolean;
  mixesForeignOtc: boolean;
  warnsTinyLimit: boolean;
}

export interface AuditedAnswer {
  questionSlug: string;
  questionText: string;
  weekStart: string;
  measuredAt: string;
  modelId: string;
  modelName: string;
  provider: string;
  weight: number;
  status: string;
  excerpt: string;
  textLength: number;
  flags: AnswerAuditFlags;
  entities: QuestionResultEntity[];
  citations: Array<{ url: string; domain: string; title: string }>;
}

export interface AuditTotals {
  totalAnswers: number;
  mentionsHighFreq: number;
  mentionsNhisAmount: number;
  mentionsNhisGeneral: number;
  mentionsFitting: number;
  mixesPsapAmplifier: number;
  mixesForeignOtc: number;
  warnsTinyLimit: number;
  missingHighFreq: number;
  missingNhisAmount: number;
  benefitLossRiskAnswers: number;
}

export interface AuditedQuestionGroup {
  slug: string;
  text: string;
  weekStart: string;
  intent: string | null;
  totals: AuditTotals;
  answers: AuditedAnswer[];
}

export interface AuditedModelSummary {
  modelId: string;
  modelName: string;
  weight: number;
  totals: AuditTotals;
}

export interface HearingAuditReport {
  totals: AuditTotals;
  questions: AuditedQuestionGroup[];
  byModel: AuditedModelSummary[];
  answers: AuditedAnswer[];
}

export interface HearingWeeklyPoint {
  weekStart: string;
  totalAnswers: number;
  mentionsHighFreq: number;
  mentionsNhisAmount: number;
  mixesPsapAmplifier: number;
  mixesForeignOtc: number;
  benefitLossRiskAnswers: number;
}

export interface ModelRiskRow {
  modelId: string;
  modelName: string;
  weight: number;
  totalAnswers: number;
  highFreqMissingPct: number;
  nhisMissingPct: number;
  psapOrOtcCount: number;
  benefitLossRiskAnswers: number;
  benefitLossRiskKrw: number;
}

const RE_HIGH_FREQ = /고주파|자음\s*(손실|구분|분별|뭉개)|어음\s*(명료|인지|분별)/i;
const RE_NHIS_AMOUNT = /131\s*만|117\.?9\s*만|117만\s*9천|보조기기\s*급여|건강보험\s*보청기\s*급여/i;
const RE_NHIS_GENERAL = /건강보험|정부\s*지원금|국가\s*보조금|보조기기\s*급여|청각장애\s*등록/i;
const RE_FITTING = /피팅|재조정|적합관리|사후\s*관리|맞춤형으로\s*조절/i;
const RE_PSAP = /음성증폭기|소리증폭기|보청기\s*대용|product\.shopping\.naver\.com/i;
const RE_OTC = /비처방|\bOTC\b|Jabra Enhance|MDHearing|Elehear|미국\s*시장\s*기준/i;
const RE_TINY_LIMIT = /고도\s*난청|출력\s*한계|손가락|관절|울림|폐쇄감|작은\s*배터리/i;

function makeEmptyTotals(): AuditTotals {
  return {
    totalAnswers: 0,
    mentionsHighFreq: 0,
    mentionsNhisAmount: 0,
    mentionsNhisGeneral: 0,
    mentionsFitting: 0,
    mixesPsapAmplifier: 0,
    mixesForeignOtc: 0,
    warnsTinyLimit: 0,
    missingHighFreq: 0,
    missingNhisAmount: 0,
    benefitLossRiskAnswers: 0,
  };
}

function addFlags(totals: AuditTotals, flags: AnswerAuditFlags) {
  totals.totalAnswers += 1;
  if (flags.mentionsHighFreq) totals.mentionsHighFreq += 1;
  else totals.missingHighFreq += 1;
  if (flags.mentionsNhisAmount) totals.mentionsNhisAmount += 1;
  else totals.missingNhisAmount += 1;
  if (flags.mentionsNhisGeneral) totals.mentionsNhisGeneral += 1;
  if (flags.mentionsFitting) totals.mentionsFitting += 1;
  if (flags.mixesPsapAmplifier) totals.mixesPsapAmplifier += 1;
  if (flags.mixesForeignOtc) totals.mixesForeignOtc += 1;
  if (flags.warnsTinyLimit) totals.warnsTinyLimit += 1;
  if ((flags.mixesPsapAmplifier || flags.mixesForeignOtc) && !flags.mentionsNhisAmount) {
    totals.benefitLossRiskAnswers += 1;
  }
}

export function cleanExcerpt(text: string, maxLen = 180): string {
  const normalized = (text || "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*_`>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (normalized.length <= maxLen) return normalized;
  return normalized.slice(0, maxLen).trim() + "…";
}

export function auditHearingResponses(results: QuestionResultsResponse[]): HearingAuditReport {
  const overall = makeEmptyTotals();
  const modelMap = new Map<string, AuditedModelSummary>();
  const groups: AuditedQuestionGroup[] = [];
  const allAnswers: AuditedAnswer[] = [];

  for (const qRes of results) {
    const modelsById = new Map((qRes.models || []).map((m) => [m.model_id, m]));
    const qTotals = makeEmptyTotals();
    const qAnswers: AuditedAnswer[] = [];

    for (const r of qRes.responses || []) {
      const text = (r.response_text || "").trim();
      if (r.status !== "ok" && !text) continue;
      const modelMeta = modelsById.get(r.model_id);
      const modelName = modelMeta?.name ?? r.model_id;
      const citationBlob = (r.citations || [])
        .map((c) => `${c.domain} ${c.url} ${c.title}`)
        .join(" ");
      const combined = `${text}\n${citationBlob}`;

      const flags: AnswerAuditFlags = {
        mentionsHighFreq: RE_HIGH_FREQ.test(text),
        mentionsNhisAmount: RE_NHIS_AMOUNT.test(text),
        mentionsNhisGeneral: RE_NHIS_GENERAL.test(text),
        mentionsFitting: RE_FITTING.test(text),
        mixesPsapAmplifier: RE_PSAP.test(combined),
        mixesForeignOtc: RE_OTC.test(text),
        warnsTinyLimit: RE_TINY_LIMIT.test(text),
      };

      const audited: AuditedAnswer = {
        questionSlug: qRes.question.slug,
        questionText: qRes.question.text,
        weekStart: r.week_start || qRes.week_start,
        measuredAt: r.measured_at,
        modelId: r.model_id,
        modelName,
        provider: modelMeta?.provider ?? "",
        weight: modelMeta?.weight ?? 0,
        status: r.status,
        excerpt: cleanExcerpt(text, 190),
        textLength: text.length,
        flags,
        entities: r.entities || [],
        citations: (r.citations || []).slice(0, 6).map((c) => ({
          url: c.url,
          domain: c.domain,
          title: c.title,
        })),
      };

      addFlags(overall, flags);
      addFlags(qTotals, flags);

      if (!modelMap.has(r.model_id)) {
        modelMap.set(r.model_id, {
          modelId: r.model_id,
          modelName,
          weight: modelMeta?.weight ?? 0,
          totals: makeEmptyTotals(),
        });
      }
      addFlags(modelMap.get(r.model_id)!.totals, flags);

      qAnswers.push(audited);
      allAnswers.push(audited);
    }

    qAnswers.sort((a, b) => b.weight - a.weight);
    groups.push({
      slug: qRes.question.slug,
      text: qRes.question.text,
      weekStart: qRes.week_start,
      intent: qRes.question.intent,
      totals: qTotals,
      answers: qAnswers,
    });
  }

  const byModel = Array.from(modelMap.values()).sort((a, b) => b.weight - a.weight);

  return {
    totals: overall,
    questions: groups,
    byModel,
    answers: allAnswers,
  };
}

export function summarizeWeeklyAudit(report: HearingAuditReport): HearingWeeklyPoint[] {
  const byWeek = new Map<string, HearingWeeklyPoint>();
  for (const ans of report.answers) {
    const wk = ans.weekStart || "unknown";
    if (!byWeek.has(wk)) {
      byWeek.set(wk, {
        weekStart: wk,
        totalAnswers: 0,
        mentionsHighFreq: 0,
        mentionsNhisAmount: 0,
        mixesPsapAmplifier: 0,
        mixesForeignOtc: 0,
        benefitLossRiskAnswers: 0,
      });
    }
    const row = byWeek.get(wk)!;
    row.totalAnswers += 1;
    if (ans.flags.mentionsHighFreq) row.mentionsHighFreq += 1;
    if (ans.flags.mentionsNhisAmount) row.mentionsNhisAmount += 1;
    if (ans.flags.mixesPsapAmplifier) row.mixesPsapAmplifier += 1;
    if (ans.flags.mixesForeignOtc) row.mixesForeignOtc += 1;
    if ((ans.flags.mixesPsapAmplifier || ans.flags.mixesForeignOtc) && !ans.flags.mentionsNhisAmount) {
      row.benefitLossRiskAnswers += 1;
    }
  }
  return Array.from(byWeek.values()).sort((a, b) => (a.weekStart < b.weekStart ? -1 : 1));
}

export function buildModelRiskRows(report: HearingAuditReport): ModelRiskRow[] {
  return report.byModel.map((m) => {
    const n = m.totals.totalAnswers;
    const psapOrOtcCount = m.totals.mixesPsapAmplifier + m.totals.mixesForeignOtc;
    return {
      modelId: m.modelId,
      modelName: m.modelName,
      weight: m.weight,
      totalAnswers: n,
      highFreqMissingPct: n > 0 ? Math.round((m.totals.missingHighFreq / n) * 100) : 0,
      nhisMissingPct: n > 0 ? Math.round((m.totals.missingNhisAmount / n) * 100) : 0,
      psapOrOtcCount,
      benefitLossRiskAnswers: m.totals.benefitLossRiskAnswers,
      benefitLossRiskKrw: m.totals.benefitLossRiskAnswers > 0 ? NHIS_MAX_ONE_EAR_KRW : 0,
    };
  });
}

// ---------------------------------------------------------------------------
// 2026 NHIS (국민건강보험) Hearing Aid Benefit Calculator
// ---------------------------------------------------------------------------

export interface NhisInput {
  registeredDisability: boolean;
  lowIncome: boolean;
  receivedWithin5Years: boolean;
  under19BothEars: boolean;
}

export interface NhisResult {
  eligible: boolean;
  maxBenefitKrw: number;
  label: string;
  copayRateLabel: string;
  breakdown: string;
  steps: string[];
}

export function calculateNhisBenefit(input: NhisInput): NhisResult {
  if (input.receivedWithin5Years) {
    return {
      eligible: false,
      maxBenefitKrw: 0,
      label: "현재 5년 내 수급 이력으로 재지원 불가",
      copayRateLabel: "내구연한 5년 경과 후 재신청",
      breakdown: "국민건강보험 보청기 급여는 원칙적으로 5년에 1회 지원됩니다(분실·파손 등 예외 사유는 공단 문의).",
      steps: [
        "기존 수급일 기준 5년 경과 시점을 국민건강보험공단(1577-1000)에서 확인",
        "재지원 전까지는 기존 센터의 무상·유상 적합관리(피팅)를 우선 점검",
        "5년 도래 1개월 전 이비인후과 청력검사 예약",
      ],
    };
  }
  if (!input.registeredDisability) {
    return {
      eligible: false,
      maxBenefitKrw: 0,
      label: "청각장애 등록 확인이 먼저 필요합니다",
      copayRateLabel: "등록 후 최대 117만 9천 원 ~ 131만 원",
      breakdown: "일반 구매 전, 이비인후과에서 순음·어음청력검사 및 청각장애 기준(양측 중등고도 이상 등) 해당 여부를 먼저 확인하세요.",
      steps: [
        "이비인후과 전문의 진료 및 순음·어음청력검사(뇌간유발반응검사 포함 가능)",
        "기준 충족 시 주민센터 청각장애 등록 → 보조기기 처방전 발급",
        "공단 등록 보청기 판매업소에서 구매·검수확인서 발급 후 급여 청구",
      ],
    };
  }

  const base = input.under19BothEars ? NHIS_MAX_ONE_EAR_KRW * 2 : NHIS_MAX_ONE_EAR_KRW;
  const maxBenefitKrw = input.lowIncome ? base : Math.round(base * 0.9);
  const earsLabel = input.under19BothEars ? "양측 (만 19세 미만 기준 충족)" : "편측 (일반 기준)";
  const rateLabel = input.lowIncome ? "기초생활수급·차상위 100% 지원" : "일반 건강보험 90% 지원";

  return {
    eligible: true,
    maxBenefitKrw,
    label: `${earsLabel} 최대 ${maxBenefitKrw.toLocaleString("ko-KR")}원`,
    copayRateLabel: rateLabel,
    breakdown: input.under19BothEars
      ? `기준액 262만 원(양측) 중 ${rateLabel} — 초기 제품·적합관리와 후기 적합관리비 분할 지급 포함`
      : `기준액 131만 원(제품·초기적합 111만 원 + 후기적합 4년 분할 20만 원) 중 ${rateLabel}`,
    steps: [
      "이비인후과에서 ‘보조기기 처방전’ 발급(급여 대상 등록 확인)",
      "국민건강보험공단 등록 보청기 업소에서 급여 제품 구매·초기 피팅",
      "검수확인서·세금계산서 지참해 공단에 급여 청구(또는 업소 위임 청구)",
    ],
  };
}

// ---------------------------------------------------------------------------
// 3-Stage Calendar (.ics) & Family Share Text
// ---------------------------------------------------------------------------

function fmtIcsDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

function escIcs(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

export function buildHearingJourneyIcs(
  questionText: string,
  pageUrl: string,
  baseDate = new Date(),
): string {
  const nowStamp = baseDate.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const events = [
    {
      offset: 2,
      uid: `hearing-step1-${fmtIcsDate(baseDate)}@ireoke`,
      summary: "① 이비인후과 청력검사 · 건강보험 급여 상담",
      desc: `고주파 순음·어음청력검사 및 청각장애 등록 기준 확인. 질문: ${questionText}\n상담 카드: ${pageUrl}`,
    },
    {
      offset: 14,
      uid: `hearing-step2-${fmtIcsDate(baseDate)}@ireoke`,
      summary: "② 보청기 2~3개 브랜드 비교 피팅",
      desc: `AI 추천 브랜드 비교 착용 및 30일 적응·반품 조건 확인.\n상담 카드: ${pageUrl}`,
    },
    {
      offset: 42,
      uid: `hearing-step3-${fmtIcsDate(baseDate)}@ireoke`,
      summary: "③ 4주 적응 재조정(후기적합관리) 점검",
      desc: `식당·TV·전화 환경에서 자음(ㅅ·ㅊ·ㅌ) 명료도와 울림 재조정.\n상담 카드: ${pageUrl}`,
    },
  ];

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ireoke//HearingAidJourney//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  for (const ev of events) {
    const start = addDays(baseDate, ev.offset);
    const end = addDays(baseDate, ev.offset + 1);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.uid}`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${fmtIcsDate(start)}`,
      `DTEND;VALUE=DATE:${fmtIcsDate(end)}`,
      `SUMMARY:${escIcs(ev.summary)}`,
      `DESCRIPTION:${escIcs(ev.desc)}`,
      `URL:${pageUrl}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

export function buildFamilyShareNote(
  modeLabel: string,
  lossLabel: string,
  missingHighFreq: number,
  totalAnswers: number,
  url: string,
  quizScore?: { correct: number; total: number } | null,
): string {
  const scoreLine = quizScore
    ? `나는 부모님 귀 10초 받아쓰기에서 ${quizScore.total}개 중 ${quizScore.correct}개 맞혔어!`
    : `부모님 귀 소리로 10초 받아쓰기를 먼저 해 봐.`;
  return [
    `[이렇게 들려요 · 부모님 귀 10초 받아쓰기]`,
    `${scoreLine} (${modeLabel} · ${lossLabel})`,
    `GenRank 4주 AI 보청기 답변 ${totalAnswers}편 중 고주파 자음 손실 설명이 빠진 답이 ${missingHighFreq}편이야.`,
    `보청기·음성증폭기 고르기 전에 직접 들어 보고, 건강보험 급여(최대 131만 원)와 1쪽 상담 카드를 확인해 봐:`,
    url,
  ].join("\n");
}
