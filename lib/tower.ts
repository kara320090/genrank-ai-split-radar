import type { SplitBrandRow } from "@/types/genrank";

export const VEHICLE_CATEGORIES = {
  "products-vehicles-ev": "전기차",
  "products-vehicles-suvs": "SUV·크로스오버",
  "products-vehicles-cars": "승용차·세단",
} as const;

export type VehicleCategoryKey = keyof typeof VEHICLE_CATEGORIES;

export type TowerLimit = {
  length: number; // mm
  width: number;  // mm
  height: number; // mm
  weight: number; // kg
};

export type TowerPresetId = "medium" | "large-sedan" | "large-rv" | "ev-2024";

export type TowerPreset = TowerLimit & {
  id: TowerPresetId;
  label: string;
  sub: string;
  legal: string;
};

export const TOWER_PRESETS: TowerPreset[] = [
  {
    id: "medium",
    label: "중형 기계식",
    sub: "구형 오피스텔·상가·병원 최다",
    legal: "주차장법 시행규칙 제16조의2 중형",
    length: 5050,
    width: 1900,
    height: 1550,
    weight: 1850,
  },
  {
    id: "large-sedan",
    label: "대형 승용 타워",
    sub: "도심·강남 오피스 빌딩",
    legal: "주차장법 시행규칙 제16조의2 대형(승용)",
    length: 5300,
    width: 2150,
    height: 1550,
    weight: 2200,
  },
  {
    id: "large-rv",
    label: "대형 SUV 타워",
    sub: "신축 오피스텔·복합건물",
    legal: "주차장법 시행규칙 제16조의2 대형(RV)",
    length: 5300,
    width: 2150,
    height: 1900,
    weight: 2200,
  },
  {
    id: "ev-2024",
    label: "2024 개정 대형",
    sub: "전기차 하중 완화 신설 규격",
    legal: "2024.08 주차장법 시행규칙 개정",
    length: 5300,
    width: 2150,
    height: 1900,
    weight: 2350,
  },
];

export const DEFAULT_PRESET_ID: TowerPresetId = "medium";

export function getPreset(id: string): TowerPreset {
  return TOWER_PRESETS.find((p) => p.id === id) ?? TOWER_PRESETS[0];
}

export type VehicleSpec = {
  length: number; // mm
  width: number;  // mm
  height: number; // mm
  weight: number; // kg (공차중량)
  trim: string;
  source: string;
  altTrim?: {
    label: string;
    weight: number;
    height?: number;
  };
};

// 국내 공식 카탈로그 제원 (기준 트림 / mm, kg)
export const VEHICLE_SPECS: Record<string, VehicleSpec> = {
  // 전기차 (EV) - 15 models
  "현대-캐스퍼-일렉트릭": {
    length: 3825, width: 1610, height: 1575, weight: 1335,
    trim: "인스퍼레이션 (기본)", source: "현대자동차 국내 공식 제원표",
    altTrim: { label: "크로스 패키지 (루프랙 포함)", weight: 1370, height: 1610 },
  },
  "기아-ev3": {
    length: 4300, width: 1850, height: 1560, weight: 1750,
    trim: "스탠다드 2WD (17인치)", source: "기아 국내 공식 제원표",
    altTrim: { label: "롱레인지 2WD (19인치)", weight: 1850 },
  },
  "기아-레이-ev": {
    length: 3595, width: 1595, height: 1710, weight: 1295,
    trim: "4인승 승용 (기본)", source: "기아 국내 공식 제원표",
  },
  "byd-dolphin": {
    length: 4290, width: 1770, height: 1570, weight: 1658,
    trim: "다이내믹 / 국내 인증 기준", source: "BYD 공식 제원표",
  },
  "테슬라-model-y": {
    length: 4750, width: 1921, height: 1624, weight: 1979,
    trim: "롱레인지 AWD (국내 기준)", source: "테슬라코리아 공식 제원표",
    altTrim: { label: "퍼포먼스 AWD", weight: 2003 },
  },
  "tesla-model-y-rwd": {
    length: 4750, width: 1921, height: 1624, weight: 1909,
    trim: "RWD (19인치)", source: "테슬라코리아 공식 제원표",
  },
  "현대-아이오닉-5": {
    length: 4655, width: 1890, height: 1605, weight: 1990,
    trim: "롱레인지 2WD (19인치)", source: "현대자동차 국내 공식 제원표",
    altTrim: { label: "롱레인지 AWD (20인치)", weight: 2100 },
  },
  "볼보-ex30": {
    length: 4233, width: 1836, height: 1555, weight: 1810,
    trim: "싱글모터 익스텐디드", source: "볼보자동차코리아 공식 제원표",
    altTrim: { label: "트윈모터 퍼포먼스", weight: 1960 },
  },
  "기아-ev6": {
    length: 4695, width: 1880, height: 1550, weight: 1985,
    trim: "롱레인지 2WD (19인치)", source: "기아 국내 공식 제원표",
    altTrim: { label: "롱레인지 AWD (20인치)", weight: 2090 },
  },
  "기아-ev5": {
    length: 4615, width: 1875, height: 1715, weight: 1970,
    trim: "롱레인지 2WD (기준)", source: "기아 글로벌·국내 제원표",
  },
  "bmw-ix3-2": {
    length: 4735, width: 1890, height: 1670, weight: 2235,
    trim: "M 스포츠 (국내 기준)", source: "BMW코리아 공식 제원표",
  },
  "tesla-model-3-2": {
    length: 4720, width: 1850, height: 1440, weight: 1765,
    trim: "RWD (18인치)", source: "테슬라코리아 공식 제원표",
    altTrim: { label: "롱레인지 AWD", weight: 1828 },
  },
  "현대-아이오닉-6": {
    length: 4855, width: 1880, height: 1495, weight: 1800,
    trim: "스탠다드 2WD (18인치)", source: "현대자동차 국내 공식 제원표",
    altTrim: { label: "롱레인지 2WD (20인치)", weight: 1930 },
  },
  "현대-더-뉴-아이오닉6-롱레인지": {
    length: 4925, width: 1880, height: 1495, weight: 1955,
    trim: "롱레인지 2WD", source: "현대자동차 국내 공식 제원표",
    altTrim: { label: "롱레인지 AWD", weight: 2065 },
  },
  "현대-코나-일렉트릭": {
    length: 4355, width: 1825, height: 1575, weight: 1700,
    trim: "롱레인지 2WD (17인치)", source: "현대자동차 국내 공식 제원표",
  },

  // SUV 및 크로스오버 - 15 models
  "기아-셀토스": {
    length: 4390, width: 1800, height: 1600, weight: 1350,
    trim: "1.6 가솔린 터보 2WD", source: "기아 국내 공식 제원표",
  },
  "hyundai-palisade-2": {
    length: 5060, width: 1980, height: 1805, weight: 1975,
    trim: "디 올 뉴 2.5 터보 2WD", source: "현대자동차 국내 공식 제원표",
    altTrim: { label: "2.5 터보 AWD", weight: 2075 },
  },
  "기아-쏘렌토": {
    length: 4815, width: 1900, height: 1700, weight: 1715,
    trim: "2.5 가솔린 터보 2WD", source: "기아 국내 공식 제원표",
    altTrim: { label: "2.5 가솔린 터보 AWD", weight: 1795 },
  },
  "기아-쏘렌토-하이브리드": {
    length: 4815, width: 1900, height: 1700, weight: 1765,
    trim: "1.6 터보 하이브리드 2WD", source: "기아 국내 공식 제원표",
    altTrim: { label: "하이브리드 AWD", weight: 1835 },
  },
  "현대-싼타페": {
    length: 4830, width: 1900, height: 1720, weight: 1775,
    trim: "2.5 가솔린 터보 2WD", source: "현대자동차 국내 공식 제원표",
    altTrim: { label: "하이브리드 AWD", weight: 1935 },
  },
  "기아-니로-하이브리드": {
    length: 4420, width: 1825, height: 1545, weight: 1405,
    trim: "1.6 하이브리드 (16인치)", source: "기아 국내 공식 제원표",
  },
  "기아-스포티지": {
    length: 4685, width: 1865, height: 1660, weight: 1555,
    trim: "1.6 가솔린 터보 2WD", source: "기아 국내 공식 제원표",
  },
  "기아-스포티지-하이브리드": {
    length: 4685, width: 1865, height: 1660, weight: 1645,
    trim: "1.6 터보 하이브리드 2WD", source: "기아 국내 공식 제원표",
  },
  "쉐보레-트랙스-크로스오버": {
    length: 4540, width: 1825, height: 1560, weight: 1300,
    trim: "1.2 가솔린 터보", source: "한국GM 공식 제원표",
  },
  "현대-투싼": {
    length: 4640, width: 1865, height: 1665, weight: 1540,
    trim: "1.6 가솔린 터보 2WD", source: "현대자동차 국내 공식 제원표",
  },
  "bmw-x3-2": {
    length: 4755, width: 1920, height: 1660, weight: 1925,
    trim: "20 xDrive", source: "BMW코리아 공식 제원표",
  },
  "현대-코나": {
    length: 4350, width: 1825, height: 1580, weight: 1375,
    trim: "1.6 가솔린 터보 2WD", source: "현대자동차 국내 공식 제원표",
  },
  "현대-코나-하이브리드": {
    length: 4350, width: 1825, height: 1580, weight: 1440,
    trim: "1.6 하이브리드 2WD", source: "현대자동차 국내 공식 제원표",
  },
  "kia-ev9-2": {
    length: 5010, width: 1980, height: 1755, weight: 2550,
    trim: "롱레인지 2WD (19인치)", source: "기아 국내 공식 제원표",
  },

  // 승용차 및 세단 - 15 models
  "현대-아반떼": {
    length: 4710, width: 1825, height: 1420, weight: 1235,
    trim: "1.6 가솔린 (15인치)", source: "현대자동차 국내 공식 제원표",
  },
  "현대-아반떼-하이브리드": {
    length: 4710, width: 1825, height: 1420, weight: 1335,
    trim: "1.6 하이브리드", source: "현대자동차 국내 공식 제원표",
  },
  "제네시스-g80": {
    length: 5005, width: 1925, height: 1465, weight: 1855,
    trim: "2.5 가솔린 터보 2WD", source: "제네시스 국내 공식 제원표",
    altTrim: { label: "2.5 터보 AWD", weight: 1935 },
  },
  "기아-모닝": {
    length: 3595, width: 1595, height: 1485, weight: 955,
    trim: "1.0 가솔린 (14인치)", source: "기아 국내 공식 제원표",
  },
  "기아-k8": {
    length: 5050, width: 1880, height: 1455, weight: 1580,
    trim: "2.5 가솔린", source: "기아 국내 공식 제원표",
    altTrim: { label: "1.6 터보 하이브리드", weight: 1645 },
  },
  "현대-그랜저": {
    length: 5035, width: 1880, height: 1460, weight: 1620,
    trim: "2.5 가솔린", source: "현대자동차 국내 공식 제원표",
  },
  "현대-그랜저-하이브리드": {
    length: 5035, width: 1880, height: 1460, weight: 1700,
    trim: "1.6 터보 하이브리드", source: "현대자동차 국내 공식 제원표",
  },
  "기아-레이": {
    length: 3595, width: 1595, height: 1700, weight: 1040,
    trim: "1.0 가솔린 승용", source: "기아 국내 공식 제원표",
  },
  "캐스퍼": {
    length: 3595, width: 1595, height: 1575, weight: 985,
    trim: "1.0 가솔린", source: "현대자동차 국내 공식 제원표",
  },
  "기아-k5": {
    length: 4905, width: 1860, height: 1445, weight: 1440,
    trim: "2.0 가솔린", source: "기아 국내 공식 제원표",
  },
  "기아-k5-하이브리드": {
    length: 4905, width: 1860, height: 1445, weight: 1525,
    trim: "2.0 하이브리드", source: "기아 국내 공식 제원표",
  },
  "현대-쏘나타": {
    length: 4910, width: 1860, height: 1445, weight: 1445,
    trim: "2.0 가솔린", source: "현대자동차 국내 공식 제원표",
  },
  "현대-쏘나타-하이브리드": {
    length: 4910, width: 1860, height: 1445, weight: 1530,
    trim: "2.0 하이브리드", source: "현대자동차 국내 공식 제원표",
  },
  "메르세데스-벤츠-e클래스": {
    length: 4955, width: 1880, height: 1475, weight: 1870,
    trim: "E 200 아방가르드", source: "메르세데스-벤츠코리아 공식 제원표",
  },
  "bmw-5시리즈": {
    length: 5060, width: 1900, height: 1515, weight: 1790,
    trim: "520i", source: "BMW코리아 공식 제원표",
  },
};

function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[\s_-]+/g, "").trim();
}

const NORMALIZED_INDEX = new Map<string, VehicleSpec>(
  Object.entries(VEHICLE_SPECS).map(([slug, spec]) => [normalizeKey(slug), spec]),
);

export function lookupVehicleSpec(slug: string, name = ""): VehicleSpec | null {
  const direct = VEHICLE_SPECS[slug];
  if (direct) return direct;
  const decoded = (() => {
    try {
      return decodeURIComponent(slug);
    } catch {
      return slug;
    }
  })();
  if (VEHICLE_SPECS[decoded]) return VEHICLE_SPECS[decoded];
  const bySlug = NORMALIZED_INDEX.get(normalizeKey(decoded));
  if (bySlug) return bySlug;
  if (name) {
    const byName = NORMALIZED_INDEX.get(normalizeKey(name));
    if (byName) return byName;
  }
  return null;
}

export type EvalOptions = {
  roofRack?: boolean;
  mirrorUnfolded?: boolean;
  useAltTrim?: boolean;
  payloadKg?: number;
};

export type AxisKey = "length" | "width" | "height" | "weight";
export type AxisLabel = "전장" | "전폭" | "전고" | "공차중량";

export const AXIS_META: Record<AxisKey, { label: AxisLabel; unit: "mm" | "kg"; tightThreshold: number }> = {
  length: { label: "전장", unit: "mm", tightThreshold: 15 },
  width: { label: "전폭", unit: "mm", tightThreshold: 15 },
  height: { label: "전고", unit: "mm", tightThreshold: 10 },
  weight: { label: "공차중량", unit: "kg", tightThreshold: 25 },
};

export type AxisFailure = {
  axis: AxisKey;
  label: AxisLabel;
  unit: "mm" | "kg";
  actual: number;
  limit: number;
  overflow: number;
};

export type ParkingEvaluation = {
  pass: boolean;
  tight: boolean;
  effective: TowerLimit;
  margins: TowerLimit; // positive = clearance remaining, negative = overflow
  failures: AxisFailure[];
  tightAxes: AxisKey[];
  minClearanceMm: number;
  trimLabel: string;
};

export function evaluateParking(
  spec: VehicleSpec,
  limit: TowerLimit,
  options: EvalOptions = {},
): ParkingEvaluation {
  const useAlt = Boolean(options.useAltTrim && spec.altTrim);
  const baseWeight = useAlt ? spec.altTrim!.weight : spec.weight;
  const baseHeight = useAlt && spec.altTrim?.height ? spec.altTrim.height : spec.height;
  const payload = Number.isFinite(options.payloadKg) ? Math.max(0, options.payloadKg ?? 0) : 0;

  const effective: TowerLimit = {
    length: spec.length,
    width: spec.width + (options.mirrorUnfolded ? 220 : 0),
    height: baseHeight + (options.roofRack ? 80 : 0),
    weight: baseWeight + payload,
  };

  const margins: TowerLimit = {
    length: limit.length - effective.length,
    width: limit.width - effective.width,
    height: limit.height - effective.height,
    weight: limit.weight - effective.weight,
  };

  const failures: AxisFailure[] = [];
  const tightAxes: AxisKey[] = [];

  (["length", "width", "height", "weight"] as AxisKey[]).forEach((axis) => {
    const meta = AXIS_META[axis];
    if (margins[axis] < 0) {
      failures.push({
        axis,
        label: meta.label,
        unit: meta.unit,
        actual: effective[axis],
        limit: limit[axis],
        overflow: Math.abs(margins[axis]),
      });
    } else if (margins[axis] <= meta.tightThreshold) {
      tightAxes.push(axis);
    }
  });

  const pass = failures.length === 0;
  const tight = pass && tightAxes.length > 0;
  const minClearanceMm = Math.min(margins.length, margins.width, margins.height);
  const trimLabel = useAlt ? spec.altTrim!.label : spec.trim;

  return { pass, tight, effective, margins, failures, tightAxes, minClearanceMm, trimLabel };
}

export type TowerVehicleEntry = {
  row: SplitBrandRow;
  spec: VehicleSpec | null;
  topQuestions: Array<{ slug: string; text: string; rate: number }>;
};

export type EvaluatedEntry = TowerVehicleEntry & {
  evaluation: ParkingEvaluation | null;
};

export function summarizeCategoryTower(
  entries: TowerVehicleEntry[],
  limit: TowerLimit,
  options: EvalOptions = {},
) {
  const evaluated: EvaluatedEntry[] = entries.map((entry) => ({
    ...entry,
    evaluation: entry.spec ? evaluateParking(entry.spec, limit, options) : null,
  }));
  const matched = evaluated.filter((e) => e.evaluation !== null);
  const passed = matched.filter((e) => e.evaluation!.pass);
  const failed = matched.filter((e) => !e.evaluation!.pass);
  const tight = matched.filter((e) => e.evaluation!.tight);
  const unknown = evaluated.filter((e) => e.evaluation === null);
  const passRate = matched.length ? Math.round((passed.length / matched.length) * 100) : 0;

  return {
    entries: evaluated,
    matched,
    passed,
    failed,
    tight,
    unknown,
    passRate,
    topBlocked: failed[0] ?? null,
    topAlternatives: passed.slice(0, 4),
  };
}

export function formatFailureBadge(evaluation: ParkingEvaluation): string {
  if (evaluation.pass) {
    return evaluation.tight ? "턱걸이 주의" : "진입 가능";
  }
  if (evaluation.failures.length === 1) {
    const f = evaluation.failures[0];
    return `${f.label} +${f.overflow.toLocaleString("ko-KR")}${f.unit} 초과`;
  }
  return `${evaluation.failures.length}개 항목 초과`;
}

export function buildInquiryMessage(
  carName: string,
  evaluation: ParkingEvaluation,
  towerLabel: string,
  limit: TowerLimit,
): string {
  const { effective, pass, failures } = evaluation;
  const specLine = `전장 ${effective.length.toLocaleString("ko-KR")}mm · 전폭 ${effective.width.toLocaleString("ko-KR")}mm · 전고 ${effective.height.toLocaleString("ko-KR")}mm · 공차중량 ${effective.weight.toLocaleString("ko-KR")}kg`;
  const limitLine = `전장 ${limit.length.toLocaleString("ko-KR")}mm · 전폭 ${limit.width.toLocaleString("ko-KR")}mm · 전고 ${limit.height.toLocaleString("ko-KR")}mm · 중량 ${limit.weight.toLocaleString("ko-KR")}kg`;
  const verdictLine = pass
    ? "표기 제원상 진입 가능(실측 여유·타워 내부 오차 확인 필요)"
    : `진입 불가 판정 (${failures.map((f) => `${f.label} +${f.overflow}${f.unit} 초과`).join(", ")})`;
  return [
    `[기계식 주차장 진입 가능 여부 문의]`,
    `차종: ${carName} (${evaluation.trimLabel})`,
    `차량 제원: ${specLine}`,
    `기준 규격(${towerLabel}): ${limitLine}`,
    `사전 판정: ${verdictLine}`,
    `실제 타워 팔레트 규격(사이드미러 접힘 폭·천장 여유·하중 제한) 확인 부탁드립니다.`,
    `(참고: GenRank.com 추천 차종 + 국토교통부 주차장법 시행규칙 제16조의2 기준)`,
  ].join("\n");
}
