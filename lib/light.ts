import type { QuestionResultsResponse } from "@/types/genrank";

export const LIGHTING_CATEGORY_KEY = "products-home-lighting";
export const DESK_LAMP_QUESTION_SLUG = "home-lighting-best-desk-lamp";

export type RoomGoalId = "study" | "work" | "sleep";

export interface RoomGoal {
  id: RoomGoalId;
  label: string;
  shortLabel: string;
  summary: string;
  targetLux: number;
  minLux: number;
  maxLux: number;
  minKelvin: number;
  maxKelvin: number;
  maxContrastRatio: number;
  ksRef: string;
}

/** KS A 3011 (조도 기준) 기반 책상 작업별 권장 조도·색온도·휘도 대비 */
export const ROOM_GOALS: RoomGoal[] = [
  {
    id: "study",
    label: "공부·독서",
    shortLabel: "공부",
    summary: "교재·노트 작은 글씨가 오래 선명하게 보이는 책상 기준",
    targetLux: 500,
    minLux: 300,
    maxLux: 750,
    minKelvin: 4000,
    maxKelvin: 5000,
    maxContrastRatio: 3,
    ksRef: "KS A 3011 학습·독서 300~600 lx (중앙 권장 500 lx)",
  },
  {
    id: "work",
    label: "모니터·정밀 작업",
    shortLabel: "작업",
    summary: "서류·도면과 화면을 번갈아 볼 때 눈부심을 줄이는 기준",
    targetLux: 750,
    minLux: 600,
    maxLux: 1100,
    minKelvin: 4500,
    maxKelvin: 5500,
    maxContrastRatio: 3,
    ksRef: "KS A 3011 정밀 작업 600~1000 lx (중앙 권장 750 lx)",
  },
  {
    id: "sleep",
    label: "야간 휴식·취침 전",
    shortLabel: "휴식",
    summary: "멜라토닌 억제를 줄이면서 가볍게 책을 넘기는 취침 전 기준",
    targetLux: 120,
    minLux: 70,
    maxLux: 200,
    minKelvin: 2700,
    maxKelvin: 3200,
    maxContrastRatio: 3,
    ksRef: "KS A 3011 휴식·수면 전 70~150 lx · 전구색 3000K 안팎",
  },
];

export const DEFAULT_GOAL_ID: RoomGoalId = "study";

export function getRoomGoal(goalId?: string | null): RoomGoal {
  return ROOM_GOALS.find((g) => g.id === goalId) ?? ROOM_GOALS[0];
}

export interface RoomPreset {
  id: "ceiling" | "dark-room" | "dim-lamp" | "day-window";
  label: string;
  desc: string;
  lux: number;
  kelvin: number;
}

export const ROOM_PRESETS: RoomPreset[] = [
  {
    id: "ceiling",
    label: "거실·방 천장등만",
    desc: "일반 LED 방등 하나 켠 밤",
    lux: 210,
    kelvin: 6500,
  },
  {
    id: "dark-room",
    label: "불 끈 어두운 방",
    desc: "모니터 불빛만 있는 새벽",
    lux: 35,
    kelvin: 3000,
  },
  {
    id: "dim-lamp",
    label: "무드등만 켠 방",
    desc: "취침 전 노란 스탠드 하나",
    lux: 90,
    kelvin: 3000,
  },
  {
    id: "day-window",
    label: "낮 창가 책상",
    desc: "흐린 낮 창문 옆 자연광",
    lux: 480,
    kelvin: 5500,
  },
];

export interface LampSpec {
  id: string;
  matchKeys: string[];
  form: "desk" | "smart" | "pendant" | "indirect" | "mood" | "floor";
  formLabel: string;
  /** 40cm 수직 거리 기준 책상 중앙 최대 조도(lx) */
  luxAt40cm: number;
  /** 기본 색온도(K) */
  kelvin: number;
  /** 조정 가능 색온도 범위 */
  kelvinRange: [number, number];
  /** KS A 3011 책상 비춤 적합 빔 폭(cm) */
  beamWidthCm: number;
  cri: number;
  dimmable: boolean;
  glareShield: boolean;
  specNote: string;
  specSourceLabel: string;
}

const DEFAULT_LAMP_SPEC: Omit<LampSpec, "id" | "matchKeys"> = {
  form: "desk",
  formLabel: "일반 탁상 조명",
  luxAt40cm: 520,
  kelvin: 4000,
  kelvinRange: [3000, 5000],
  beamWidthCm: 65,
  cri: 90,
  dimmable: true,
  glareShield: false,
  specNote: "개별 광학 사양이 아직 등록되지 않아 일반 LED 탁상 조명(40cm 520lx·4000K) 기준으로 계산했습니다.",
  specSourceLabel: "일반 LED 스탠드 가정값",
};

/** 제조사 공개 사양 기반 주요 조명 광학 프로파일 */
export const LAMP_OPTICS_CATALOG: LampSpec[] = [
  {
    id: "benq-mindduo",
    matchKeys: ["벤큐", "benq", "mindduo", "wit"],
    form: "desk",
    formLabel: "광학 학습 스탠드",
    luxAt40cm: 950,
    kelvin: 4000,
    kelvinRange: [2700, 5700],
    beamWidthCm: 95,
    cri: 95,
    dimmable: true,
    glareShield: true,
    specNote: "제조사 공개 사양: 40cm 높이에서 95cm 폭 500lx 이상 배광, 숨겨진 광원 차광 설계",
    specSourceLabel: "BenQ WiT MindDuo 2 공개 사양",
  },
  {
    id: "invio-light-duo",
    matchKeys: ["인비오", "invio", "light duo", "라이트 듀오"],
    form: "desk",
    formLabel: "광폭 학습 스탠드",
    luxAt40cm: 900,
    kelvin: 4500,
    kelvinRange: [3000, 6000],
    beamWidthCm: 90,
    cri: 95,
    dimmable: true,
    glareShield: true,
    specNote: "듀얼 광폭 헤드로 책과 키보드 양쪽 조도를 균일하게 맞추는 학습용 스탠드",
    specSourceLabel: "인비오 LIGHT DUO 공개 사양",
  },
  {
    id: "philips-hue",
    matchKeys: ["필립스", "philips", "hue", "휴"],
    form: "smart",
    formLabel: "스마트 조광 조명",
    luxAt40cm: 620,
    kelvin: 4000,
    kelvinRange: [2200, 6500],
    beamWidthCm: 75,
    cri: 90,
    dimmable: true,
    glareShield: true,
    specNote: "앱으로 2200~6500K 색온도·밝기 예약 가능. 책상 배치 시 방 배경등과 함께 켜면 3:1 대비 관리가 쉽습니다.",
    specSourceLabel: "Philips Hue White Ambiance 공개 범위",
  },
  {
    id: "ikea",
    matchKeys: ["이케아", "ikea", "테르티알", "포르소"],
    form: "desk",
    formLabel: "관절형 탁상 스탠드",
    luxAt40cm: 580,
    kelvin: 3000,
    kelvinRange: [2700, 4000],
    beamWidthCm: 55,
    cri: 90,
    dimmable: false,
    glareShield: false,
    specNote: "전구 교체형 관절 스탠드가 많아 장착하는 LED 전구(루멘·색온도)에 따라 책상 조도가 크게 달라집니다.",
    specSourceLabel: "이케아 기본 LED 구형(470lm) 장착 기준",
  },
  {
    id: "louis-poulsen-ph5",
    matchKeys: ["ph 5", "ph5"],
    form: "pendant",
    formLabel: "식탁 펜던트 조명",
    luxAt40cm: 420,
    kelvin: 2700,
    kelvinRange: [2700, 3000],
    beamWidthCm: 110,
    cri: 90,
    dimmable: false,
    glareShield: true,
    specNote: "3중 갓으로 눈부심을 줄이는 펜던트형. 식탁·테이블 분위기용이라 세밀한 공부에는 보조 스탠드가 필요합니다.",
    specSourceLabel: "Louis Poulsen PH 5 갓 배광 기준",
  },
  {
    id: "louis-poulsen",
    matchKeys: ["루이스폴센", "louis poulsen", "panthella", "판텔라"],
    form: "pendant",
    formLabel: "디자인 확산 조명",
    luxAt40cm: 360,
    kelvin: 2700,
    kelvinRange: [2700, 3000],
    beamWidthCm: 100,
    cri: 90,
    dimmable: false,
    glareShield: true,
    specNote: "반구형 확산 갓으로 주변을 부드럽게 밝힙니다. 어두운 방 단독 독서 시 조도가 부족할 수 있습니다.",
    specSourceLabel: "확산 갓 실내조명 대표 사양",
  },
  {
    id: "artemide",
    matchKeys: ["아르테미데", "artemide", "tolomeo", "톨로메오"],
    form: "desk",
    formLabel: "집광형 관절 스탠드",
    luxAt40cm: 760,
    kelvin: 3000,
    kelvinRange: [2700, 3000],
    beamWidthCm: 60,
    cri: 90,
    dimmable: true,
    glareShield: false,
    specNote: "국소 집중 배광이 강해 불 끈 방에서 혼자 켜면 책상-주변 대비가 3:1을 넘기 쉽습니다.",
    specSourceLabel: "Artemide Tolomeo LED 대표 사양",
  },
  {
    id: "lumena-space-s",
    matchKeys: ["루메나", "lumena", "space s"],
    form: "mood",
    formLabel: "무선 무드등",
    luxAt40cm: 130,
    kelvin: 3000,
    kelvinRange: [2200, 4000],
    beamWidthCm: 45,
    cri: 85,
    dimmable: true,
    glareShield: true,
    specNote: "침대 협탁·휴식용 저조도 무드등입니다. 40cm 공부·독서 주 조명으로 쓰기에는 조도가 부족합니다.",
    specSourceLabel: "무선 무드등(최대 150~200lm) 대표 사양",
  },
  {
    id: "flos",
    matchKeys: ["flos", "플로스", "mayday", "snoopy"],
    form: "floor",
    formLabel: "간접·오브제 조명",
    luxAt40cm: 390,
    kelvin: 2700,
    kelvinRange: [2700, 3000],
    beamWidthCm: 85,
    cri: 90,
    dimmable: true,
    glareShield: true,
    specNote: "공간 분위기·포인트 조명에 특화돼 장시간 공부·서류 작업에는 학습 스탠드를 함께 쓰는 편이 안전합니다.",
    specSourceLabel: "오브제 테이블 램프 대표 사양",
  },
  {
    id: "spiano",
    matchKeys: ["스피아노", "spiano"],
    form: "floor",
    formLabel: "장스탠드·책상 조명",
    luxAt40cm: 540,
    kelvin: 4000,
    kelvinRange: [3000, 5000],
    beamWidthCm: 70,
    cri: 88,
    dimmable: true,
    glareShield: false,
    specNote: "전구·LED 일체형 가성비 스탠드 라인업. 높이 45cm 이상이면 중심 조도가 빠르게 내려갑니다.",
    specSourceLabel: "스피아노 탁상·장스탠드 평균 사양",
  },
  {
    id: "marketb",
    matchKeys: ["마켓비", "marketb"],
    form: "desk",
    formLabel: "가성비 탁상 스탠드",
    luxAt40cm: 480,
    kelvin: 3000,
    kelvinRange: [2700, 4000],
    beamWidthCm: 55,
    cri: 85,
    dimmable: false,
    glareShield: false,
    specNote: "소켓형 스탠드 비중이 높아 고연색(CRI 90+) 주백색(4000K) LED 전구를 별도로 끼우면 시인성이 좋아집니다.",
    specSourceLabel: "마켓비 소켓형 대표 기준",
  },
  {
    id: "jangsu-t5",
    matchKeys: ["장수램프", "t5", "간접조명"],
    form: "indirect",
    formLabel: "선형 T5 간접조명",
    luxAt40cm: 290,
    kelvin: 4000,
    kelvinRange: [3000, 6500],
    beamWidthCm: 120,
    cri: 85,
    dimmable: false,
    glareShield: true,
    specNote: "선반·천장 간접등으로 방 전체 대비를 낮추는 데 유리합니다. 책상 단독 주광으로는 조도가 부족합니다.",
    specSourceLabel: "LED T5 간접조명 확산 배광 기준",
  },
  {
    id: "prism",
    matchKeys: ["프리즘", "prism", "브로드윙"],
    form: "desk",
    formLabel: "학습용 LED 스탠드",
    luxAt40cm: 1050,
    kelvin: 4500,
    kelvinRange: [3000, 5700],
    beamWidthCm: 80,
    cri: 95,
    dimmable: true,
    glareShield: true,
    specNote: "국내 대표 학습용 스탠드. 최대 밝기로 어두운 방에서 켜면 책상-주변 대비가 높아질 수 있어 배경등을 권장합니다.",
    specSourceLabel: "프리즘 브로드윙 계열 대표 사양",
  },
  {
    id: "xiaomi",
    matchKeys: ["샤오미", "xiaomi", "mijia", "미지아"],
    form: "desk",
    formLabel: "스마트 LED 스탠드",
    luxAt40cm: 820,
    kelvin: 4000,
    kelvinRange: [2600, 5000],
    beamWidthCm: 70,
    cri: 90,
    dimmable: true,
    glareShield: true,
    specNote: "연속 조광·색온도 조절이 가능해 공부(4500K)와 야간 휴식(2700K) 모두 맞출 수 있습니다.",
    specSourceLabel: "샤오미 미지아 LED 데스크 램프 대표 사양",
  },
  {
    id: "dyson",
    matchKeys: ["다이슨", "dyson", "solarcycle"],
    form: "desk",
    formLabel: "고출력 정밀 스탠드",
    luxAt40cm: 1100,
    kelvin: 4500,
    kelvinRange: [2700, 6500],
    beamWidthCm: 85,
    cri: 90,
    dimmable: true,
    glareShield: true,
    specNote: "시간대 연동 자동 조광 지원. 야간 어두운 방에서는 최대 밝기 대신 30~50% 조광으로 3:1 대비를 유지하세요.",
    specSourceLabel: "Dyson Solarcycle Morph 대표 사양",
  },
  {
    id: "ramon-il",
    matchKeys: ["라문", "ramun", "아물레또", "amuleto"],
    form: "desk",
    formLabel: "눈보호 링 스탠드",
    luxAt40cm: 880,
    kelvin: 4000,
    kelvinRange: [3000, 4500],
    beamWidthCm: 75,
    cri: 92,
    dimmable: true,
    glareShield: true,
    specNote: "링 형태 확산 헤드로 그림자를 줄여 책·악보 독서에 맞습니다.",
    specSourceLabel: "RAMUN 아물레또 대표 사양",
  },
];

export function resolveLampSpec(name: string, slug = ""): LampSpec {
  const hay = `${name} ${slug}`.toLowerCase();
  const hit = LAMP_OPTICS_CATALOG.find((item) =>
    item.matchKeys.some((key) => hay.includes(key.toLowerCase())),
  );
  if (hit) return hit;

  if (/무드등|수유등|협탁/.test(hay)) {
    return {
      ...DEFAULT_LAMP_SPEC,
      id: "generic-mood",
      matchKeys: [],
      form: "mood",
      formLabel: "무드등·보조 조명",
      luxAt40cm: 150,
      kelvin: 3000,
      kelvinRange: [2700, 3500],
      beamWidthCm: 45,
      cri: 85,
      glareShield: true,
      specNote: "무드등 계열 추정치(40cm 150lx·3000K)로 계산했습니다. 공부용으로는 보조 조명이 필요합니다.",
      specSourceLabel: "무드등 계열 일반 기준",
    };
  }
  if (/간접|t5|레일|라인/.test(hay)) {
    return {
      ...DEFAULT_LAMP_SPEC,
      id: "generic-indirect",
      matchKeys: [],
      form: "indirect",
      formLabel: "간접조명",
      luxAt40cm: 280,
      kelvin: 4000,
      beamWidthCm: 120,
      cri: 85,
      glareShield: true,
      specNote: "간접조명 추정치(40cm 280lx)로 계산했습니다. 눈부심 완화에 유리합니다.",
      specSourceLabel: "간접조명 계열 일반 기준",
    };
  }
  if (/펜던트|식탁등|거실등|천장등/.test(hay)) {
    return {
      ...DEFAULT_LAMP_SPEC,
      id: "generic-pendant",
      matchKeys: [],
      form: "pendant",
      formLabel: "펜던트·천장 조명",
      luxAt40cm: 380,
      kelvin: 3000,
      beamWidthCm: 105,
      glareShield: true,
      specNote: "펜던트·천장 확산광 추정치(40cm 380lx)로 계산했습니다.",
      specSourceLabel: "확산형 조명 일반 기준",
    };
  }
  return { ...DEFAULT_LAMP_SPEC, id: "generic-desk", matchKeys: [] };
}

/** sRGB 0..255 -> 선형 상대 휘도 */
function srgbToLinear(c: number): number {
  const s = Math.max(0, Math.min(255, c)) / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/**
 * 카메라 평균 RGB에서 상대 조도(lx) 추정값과 상관 색온도(CCT, K, McCamy 근사식)를 계산한다.
 * 스마트폰 카메라는 자동 노출이 걸리므로 절대 조도계가 아닌 실내 밝기/색온도 상대 추정값으로 표시한다.
 */
export function estimateLuxAndKelvinFromRgb(
  r: number,
  g: number,
  b: number,
): { lux: number; kelvin: number } {
  const rl = srgbToLinear(r);
  const gl = srgbToLinear(g);
  const bl = srgbToLinear(b);

  const luminance = 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
  // 실내 카메라 평균 휘도(0~1)를 실생활 책상 범위(25~900 lx)로 부드럽게 매핑
  const lux = Math.round(Math.max(25, Math.min(950, 25 + Math.pow(luminance, 0.85) * 900)));

  // CIE XYZ -> chromaticity (x, y) -> McCamy's cubic formula for CCT
  const X = 0.4124 * rl + 0.3576 * gl + 0.1805 * bl;
  const Y = 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
  const Z = 0.0193 * rl + 0.1192 * gl + 0.9505 * bl;
  const sum = X + Y + Z;

  let kelvin = 4200;
  if (sum > 0.0001) {
    const x = X / sum;
    const y = Y / sum;
    const n = (x - 0.332) / (0.1858 - y);
    if (Number.isFinite(n)) {
      const cct = 449 * n ** 3 + 3525 * n ** 2 + 6823.3 * n + 5520.33;
      kelvin = Math.round(Math.max(2200, Math.min(7500, cct)) / 50) * 50;
    }
  }
  return { lux, kelvin };
}

/** 색온도(K) -> UI 표현용 RGB (Tanner Helland 근사) */
export function kelvinToCssRgb(kelvin: number): string {
  const temp = Math.max(1800, Math.min(9000, kelvin)) / 100;
  let r: number;
  let g: number;
  let b: number;

  if (temp <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(temp) - 161.1195681661;
    b = temp <= 19 ? 0 : 138.5177312231 * Math.log(temp - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * Math.pow(temp - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(temp - 60, -0.0755148492);
    b = 255;
  }

  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r)}, ${clamp(g)}, ${clamp(b)})`;
}

export type DeskVerdict = "pass" | "glare" | "dim" | "too-bright-sleep";

export interface DeskLightEvaluation {
  goal: RoomGoal;
  lamp: LampSpec;
  heightCm: number;
  roomLux: number;
  roomKelvin: number;
  lampLuxAtDesk: number;
  totalLux: number;
  contrastRatio: number;
  effectiveKelvin: number;
  verdict: DeskVerdict;
  verdictLabel: string;
  headline: string;
  reason: string;
  actionTip: string;
  recommendedRoomLux: number;
  colorStatus: "good" | "warm" | "cool";
  colorNote: string;
}

export function evaluateDeskLight(input: {
  roomLux: number;
  roomKelvin: number;
  goalId: RoomGoalId;
  heightCm: number;
  lamp: LampSpec;
}): DeskLightEvaluation {
  const goal = getRoomGoal(input.goalId);
  const heightCm = Math.max(30, Math.min(60, Math.round(input.heightCm)));
  const roomLux = Math.max(10, Math.min(1200, Math.round(input.roomLux)));
  const roomKelvin = Math.max(2200, Math.min(7500, Math.round(input.roomKelvin)));

  // 역제곱 법칙: 40cm 기준 조도 -> 현재 높이 조도
  const lampLuxAtDesk = Math.round(input.lamp.luxAt40cm * Math.pow(40 / heightCm, 2));
  const totalLux = roomLux + lampLuxAtDesk;

  // KS A 3011 작업면 대 주변 배경 조도 대비 (권장 3:1 이내)
  const contrastRatio = Number((totalLux / Math.max(15, roomLux)).toFixed(1));

  // 광원 에너지 비중으로 혼합 색온도 산출
  const effectiveKelvin = Math.round(
    (roomLux * roomKelvin + lampLuxAtDesk * input.lamp.kelvin) / Math.max(1, totalLux) / 50,
  ) * 50;

  // 필요한 최소 주변등 밝기 (3:1 유지 기준)
  const recommendedRoomLux = Math.ceil(lampLuxAtDesk / 2);

  let colorStatus: "good" | "warm" | "cool" = "good";
  let colorNote = `색온도 ${effectiveKelvin}K · ${goal.label} 권장 범위(${goal.minKelvin}~${goal.maxKelvin}K) 안`;
  if (effectiveKelvin < goal.minKelvin - 200) {
    colorStatus = "warm";
    colorNote = `색온도 ${effectiveKelvin}K · 권장(${goal.minKelvin}K 이상)보다 따뜻해 졸릴 수 있음`;
  } else if (effectiveKelvin > goal.maxKelvin + 200) {
    colorStatus = "cool";
    colorNote = `색온도 ${effectiveKelvin}K · 권장(${goal.maxKelvin}K 이하)보다 차가워 눈이 피로할 수 있음`;
  }

  let verdict: DeskVerdict = "pass";
  let verdictLabel = "편안함";
  let headline = `책상 ${totalLux} lx · 대비 ${contrastRatio}:1 — ${goal.label} 기준 통과`;
  let reason = `KS A 3011 ${goal.label} 권장(${goal.minLux}~${goal.maxLux} lx)과 3:1 눈부심 한도를 모두 만족합니다.`;
  let actionTip = `현재 높이 ${heightCm}cm와 방 배경등(${roomLux} lx)을 그대로 유지하세요.`;

  if (goal.id === "sleep" && totalLux > goal.maxLux * 1.4) {
    verdict = "too-bright-sleep";
    verdictLabel = "취침 전 과함";
    headline = `책상 ${totalLux} lx · 대비 ${contrastRatio}:1 — 휴식하기엔 너무 밝음`;
    reason = `취침 전 권장(${goal.minLux}~${goal.maxLux} lx)보다 ${(totalLux / goal.targetLux).toFixed(1)}배 밝아 눈과 뇌가 깨어납니다.`;
    actionTip = input.lamp.dimmable
      ? `밝기를 20~30%로 줄이고 높이를 ${Math.min(60, heightCm + 15)}cm로 올리거나 전구색(2700~3000K)으로 바꾸세요.`
      : `조광이 안 되는 조명입니다. 취침 전에는 간접등·무드등만 켜고 주 조명은 끄세요.`;
  } else if (totalLux < goal.minLux) {
    verdict = "dim";
    verdictLabel = "어두움";
    headline = `책상 ${totalLux} lx · 권장 최소 ${goal.minLux} lx보다 ${goal.minLux - totalLux} lx 부족`;
    reason = `높이 ${heightCm}cm에서 스탠드가 더해주는 빛은 ${lampLuxAtDesk} lx뿐입니다. 글씨 대비가 떨어져 눈을 찡그리기 쉽습니다.`;
    const suggestedHeight = Math.max(
      30,
      Math.floor(40 * Math.sqrt(input.lamp.luxAt40cm / Math.max(50, goal.minLux - roomLux))),
    );
    actionTip =
      suggestedHeight >= 30 && suggestedHeight < heightCm
        ? `헤드를 ${suggestedHeight}cm까지 낮추거나, 방 천장등(${roomLux} lx)을 함께 켜세요.`
        : `이 조명만으로는 ${goal.label} 조도가 부족합니다. 40cm 800lx 이상 학습 스탠드나 방등 병행을 권합니다.`;
  } else if (contrastRatio > goal.maxContrastRatio) {
    verdict = "glare";
    verdictLabel = "눈부심 경고";
    headline = `대비 ${contrastRatio}:1 · KS 3:1 한도 초과 (어두운 방 스포트라이트)`;
    reason = `책상은 ${totalLux} lx로 밝지만 방 배경이 ${roomLux} lx로 어두워 동공이 수축·이완을 반복합니다.`;
    actionTip = `천장등·간접등을 최소 ${recommendedRoomLux} lx까지 켜거나, 스탠드 헤드를 ${Math.min(
      60,
      heightCm + 12,
    )}cm로 높여 빛을 넓게 퍼뜨리세요.`;
  }

  return {
    goal,
    lamp: input.lamp,
    heightCm,
    roomLux,
    roomKelvin,
    lampLuxAtDesk,
    totalLux,
    contrastRatio,
    effectiveKelvin,
    verdict,
    verdictLabel,
    headline,
    reason,
    actionTip,
    recommendedRoomLux,
    colorStatus,
    colorNote,
  };
}

export interface LightingAnswerAudit {
  totalQuestions: number;
  totalAnswers: number;
  deskLampAnswers: number;
  deskLampKsCount: number;
  deskLampGlareCount: number;
  deskLampLuxNumberCount: number;
  deskLampKelvinNumberCount: number;
  allQuestionsKsCount: number;
  allQuestionsGlareCount: number;
  allQuestionsLuxNumberCount: number;
  deskLampModelFindings: {
    modelId: string;
    hasKs: boolean;
    hasGlare3to1: boolean;
    hasLuxNumber: boolean;
    hasKelvinNumber: boolean;
    sampleLux: string | null;
    sampleKelvin: string | null;
  }[];
}

const KS_RE = /KS\s*A?\s*3011|KS\s*조도|KS\s*기준/i;
const GLARE_3TO1_RE = /(3\s*:\s*1|3대\s*1|휘도\s*대비|주변\s*조도.{0,12}대비|배경.{0,8}3배)/i;
const LUX_NUM_RE = /(\d{2,4})\s*(?:lx|lux|룩스|럭스)/i;
const KELVIN_NUM_RE = /([2-7]\d{3})\s*(?:K|켈빈)/i;

/** 실제 GenRank API v2 8개 질문 48개 응답 원문에서 조도·색온도·KS·3:1 눈부심 누락 건수를 집계 */
export function analyzeLightingAnswers(results: QuestionResultsResponse[]): LightingAnswerAudit {
  let totalAnswers = 0;
  let allQuestionsKsCount = 0;
  let allQuestionsGlareCount = 0;
  let allQuestionsLuxNumberCount = 0;

  let deskLampAnswers = 0;
  let deskLampKsCount = 0;
  let deskLampGlareCount = 0;
  let deskLampLuxNumberCount = 0;
  let deskLampKelvinNumberCount = 0;
  const deskLampModelFindings: LightingAnswerAudit["deskLampModelFindings"] = [];

  for (const q of results) {
    const isDeskLamp = q.question.slug === DESK_LAMP_QUESTION_SLUG;
    for (const r of q.responses) {
      if (r.status !== "ok" || !r.response_text) continue;
      totalAnswers += 1;
      const text = r.response_text;
      const hasKs = KS_RE.test(text);
      const hasGlare3to1 = GLARE_3TO1_RE.test(text);
      const luxMatch = text.match(LUX_NUM_RE);
      const kelvinMatch = text.match(KELVIN_NUM_RE);
      const hasLuxNumber = Boolean(luxMatch);
      const hasKelvinNumber = Boolean(kelvinMatch);

      if (hasKs) allQuestionsKsCount += 1;
      if (hasGlare3to1) allQuestionsGlareCount += 1;
      if (hasLuxNumber) allQuestionsLuxNumberCount += 1;

      if (isDeskLamp) {
        deskLampAnswers += 1;
        if (hasKs) deskLampKsCount += 1;
        if (hasGlare3to1) deskLampGlareCount += 1;
        if (hasLuxNumber) deskLampLuxNumberCount += 1;
        if (hasKelvinNumber) deskLampKelvinNumberCount += 1;
        deskLampModelFindings.push({
          modelId: r.model_id,
          hasKs,
          hasGlare3to1,
          hasLuxNumber,
          hasKelvinNumber,
          sampleLux: luxMatch ? luxMatch[0] : null,
          sampleKelvin: kelvinMatch ? kelvinMatch[0] : null,
        });
      }
    }
  }

  return {
    totalQuestions: results.length,
    totalAnswers,
    deskLampAnswers,
    deskLampKsCount,
    deskLampGlareCount,
    deskLampLuxNumberCount,
    deskLampKelvinNumberCount,
    allQuestionsKsCount,
    allQuestionsGlareCount,
    allQuestionsLuxNumberCount,
    deskLampModelFindings,
  };
}

function icsStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

/** 오늘 밤 10시 책상 재측정 + 다음 주 일요일 GenRank 새 순위 확인 2건 .ics */
export function buildLightCheckIcs(input: {
  lampName: string;
  goalLabel: string;
  totalLux: number;
  contrastRatio: number;
  verdictLabel: string;
  roomLux: number;
  heightCm: number;
  now?: Date;
}): string {
  const now = input.now ?? new Date();
  const tonight = new Date(now);
  tonight.setHours(22, 0, 0, 0);
  if (tonight.getTime() <= now.getTime()) {
    tonight.setDate(tonight.getDate() + 1);
  }
  const tonightEnd = new Date(tonight.getTime() + 15 * 60 * 1000);

  // 다음 주 일요일 오전 10시 (GenRank 주간 업데이트 확인)
  const nextSunday = new Date(now);
  const daysUntilSun = (7 - nextSunday.getDay()) % 7 || 7;
  nextSunday.setDate(nextSunday.getDate() + daysUntilSun);
  nextSunday.setHours(10, 0, 0, 0);
  const nextSundayEnd = new Date(nextSunday.getTime() + 15 * 60 * 1000);

  const summary1 = `책상 불빛 재측정 · ${input.lampName}`;
  const desc1 = `${input.goalLabel} / 현재 추정 ${input.totalLux}lx · 대비 ${input.contrastRatio}:1 (${input.verdictLabel})\\n방 배경 ${input.roomLux}lx · 높이 ${input.heightCm}cm 상태에서 밤 10시 카메라로 다시 재 보세요.`;
  const summary2 = `GenRank 조명 순위·AI 답변 다시 확인`;
  const desc2 = `지난주 저장한 책상 조명(${input.lampName})의 AI 추천 순위와 조도 기준 언급 변화를 확인합니다.`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DeskLight//GenRank//KO",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:desklight-tonight-${tonight.getTime()}@genrank-ai-split-radar`,
    `DTSTAMP:${icsStamp(now)}`,
    `DTSTART:${icsStamp(tonight)}`,
    `DTEND:${icsStamp(tonightEnd)}`,
    `SUMMARY:${escapeIcsText(summary1)}`,
    `DESCRIPTION:${desc1}`,
    "END:VEVENT",
    "BEGIN:VEVENT",
    `UID:desklight-weekly-${nextSunday.getTime()}@genrank-ai-split-radar`,
    `DTSTAMP:${icsStamp(now)}`,
    `DTSTART:${icsStamp(nextSunday)}`,
    `DTEND:${icsStamp(nextSundayEnd)}`,
    `SUMMARY:${escapeIcsText(summary2)}`,
    `DESCRIPTION:${desc2}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
}

export function buildShareDeskText(ev: DeskLightEvaluation, lampName: string, url: string): string {
  return [
    `[책상 불빛] ${lampName}`,
    `${ev.goal.label} 기준 · 추정 ${ev.totalLux} lx · 대비 ${ev.contrastRatio}:1 (${ev.verdictLabel})`,
    `조치: ${ev.actionTip}`,
    `출처: GenRank.com · ${url}`,
  ].join("\n");
}
