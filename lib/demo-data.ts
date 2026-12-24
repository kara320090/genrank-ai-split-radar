import type {
  CategoriesResponse,
  CategoryCitationsResponse,
  CategoryHistoryResponse,
  CategoryMatrixResponse,
  CategoryRankingsResponse,
  CitationType,
  EntityOverviewResponse,
  EntitySearchResponse,
  GenRankMeta,
  ModelsResponse,
  RunsResponse,
} from "@/types/genrank";

// ⚠️ 로컬 미리보기 전용 샘플 데이터입니다 (GENRANK_API_KEY 미설정 시에만 사용).
// 실제 배포 시 GENRANK_API_KEY 환경변수를 설정하면 100% 실시간 GenRank API v2 데이터로 동작합니다.

const DEMO_WEEK = "2026-12-13";
const DEMO_PREV_WEEK = "2026-12-06";
const DEMO_WEEKS = [
  "2026-10-25",
  "2026-11-01",
  "2026-11-08",
  "2026-11-15",
  "2026-11-22",
  "2026-11-29",
  "2026-12-06",
  "2026-12-13",
];
const DEMO_METHOD = "v2.11-demo";

function demoMeta(weekStart: string | null = DEMO_WEEK): GenRankMeta {
  return {
    api_version: "v2",
    language: "ko",
    scope: "national",
    region_id: null,
    methodology_version: DEMO_METHOD,
    week_start: weekStart,
    measured_at: "2026-12-14T02:15:00Z",
    generated_at: new Date().toISOString(),
  };
}

export const DEMO_MODELS: ModelsResponse = {
  meta: demoMeta(),
  models: [
    {
      model_id: "chatgpt",
      name: "ChatGPT",
      provider: "OpenAI",
      weight: 0.22,
      effective_from: "2026-09-01",
      web_search: true,
      collection: "api",
    },
    {
      model_id: "claude",
      name: "Claude",
      provider: "Anthropic",
      weight: 0.14,
      effective_from: "2026-09-01",
      web_search: true,
      collection: "api",
    },
    {
      model_id: "gemini",
      name: "Gemini",
      provider: "Google",
      weight: 0.16,
      effective_from: "2026-09-01",
      web_search: true,
      collection: "api",
    },
    {
      model_id: "google-ai-overview",
      name: "Google AI 개요",
      provider: "Google",
      weight: 0.16,
      effective_from: "2026-09-01",
      web_search: true,
      collection: "serp",
    },
    {
      model_id: "naver-ai-briefing",
      name: "네이버 AI 브리핑",
      provider: "Naver",
      weight: 0.18,
      effective_from: "2026-09-01",
      web_search: true,
      collection: "serp",
    },
    {
      model_id: "naver-ai-tab",
      name: "네이버 AI탭",
      provider: "Naver",
      weight: 0.14,
      effective_from: "2026-10-01",
      web_search: true,
      collection: "serp",
    },
  ],
  retired: [],
};

export const DEMO_RUNS: RunsResponse = {
  meta: demoMeta(),
  runs: [
    {
      id: "demo-run-51",
      week_start: DEMO_WEEK,
      scope: "national",
      language: "ko",
      trigger_type: "scheduled",
      status: "completed",
      questions_total: 6530,
      questions_completed: 6530,
      started_at: "2026-12-13T00:05:00Z",
      completed_at: "2026-12-13T08:40:00Z",
      routes: { batch: 4200, direct: 1800, openrouter: 530 },
    },
  ],
};

interface DemoBrandSeed {
  id: string;
  slug: string;
  name: string;
  aliases: string[];
  website: string;
  score: number;
  prevRank: number;
  // mentions out of 24 trials per model: [chatgpt, claude, gemini, google-aio, naver-brief, naver-tab]
  mentions: [number, number, number, number, number, number];
  ranks8w: number[];
}

interface DemoCategorySeed {
  key: string;
  name_ko: string;
  name_en: string;
  parent_key: string;
  questions: number;
  brands: DemoBrandSeed[];
  sampleQuestions: string[];
  domains: {
    domain: string;
    type: CitationType;
    weights: [number, number, number, number, number, number];
    title: string;
    url: string;
  }[];
}

const DEMO_SEEDS: DemoCategorySeed[] = [
  {
    key: "services-restaurant-brands",
    name_ko: "외식 프랜차이즈",
    name_en: "Restaurant Franchises",
    parent_key: "services",
    questions: 24,
    brands: [
      {
        id: "ent-momstouch",
        slug: "momstouch",
        name: "맘스터치",
        aliases: ["Mom's Touch", "싸이버거"],
        website: "https://www.momstouch.co.kr",
        score: 86.4,
        prevRank: 2,
        mentions: [15, 14, 16, 17, 21, 20],
        ranks8w: [2, 2, 3, 2, 2, 2, 2, 1],
      },
      {
        id: "ent-burgerking",
        slug: "burgerking",
        name: "버거킹",
        aliases: ["Burger King", "와퍼"],
        website: "https://www.burgerking.co.kr",
        score: 84.1,
        prevRank: 1,
        mentions: [21, 20, 19, 18, 12, 11],
        ranks8w: [1, 1, 1, 1, 1, 1, 1, 2],
      },
      {
        id: "ent-yupdduk",
        slug: "yupdduk",
        name: "동대문 엽기떡볶이",
        aliases: ["엽떡", "엽기떡볶이"],
        website: "https://www.yupdduk.com",
        score: 79.2,
        prevRank: 3,
        mentions: [13, 12, 14, 13, 20, 19],
        ranks8w: [4, 3, 2, 3, 3, 3, 3, 3],
      },
      {
        id: "ent-salady",
        slug: "salady",
        name: "샐러디",
        aliases: ["Salady"],
        website: "https://www.salady.com",
        score: 72.5,
        prevRank: 5,
        mentions: [16, 17, 15, 14, 10, 9],
        ranks8w: [6, 5, 5, 5, 4, 5, 5, 4],
      },
      {
        id: "ent-bhc",
        slug: "bhc",
        name: "bhc",
        aliases: ["BHC치킨", "뿌링클"],
        website: "https://www.bhc.co.kr",
        score: 71.8,
        prevRank: 4,
        // In the offline exercise each half matches another row, only their intersection is unique.
        mentions: [13, 12, 14, 14, 10, 9],
        ranks8w: [3, 4, 4, 4, 5, 4, 4, 5],
      },
      {
        id: "ent-lotteria",
        slug: "lotteria",
        name: "롯데리아",
        aliases: ["Lotteria"],
        website: "https://www.lotteeatz.com",
        score: 64.0,
        prevRank: 6,
        mentions: [10, 9, 11, 12, 14, 13],
        ranks8w: [5, 6, 6, 6, 6, 6, 6, 6],
      },
    ],
    sampleQuestions: [
      "가성비 좋은 국내 외식 프랜차이즈 추천해 줘",
      "혼밥하기 좋은 버거·치킨 브랜드 순위 알려줘",
      "20대가 가장 자주 찾는 배달 프랜차이즈 어디야?",
      "점심 식사로 무난한 프랜차이즈 브랜드 비교해 줘",
    ],
    domains: [
      {
        domain: "blog.naver.com",
        type: "portal",
        weights: [2, 1, 3, 5, 22, 20],
        title: "2026 외식 프랜차이즈 가성비 비교 후기",
        url: "https://blog.naver.com",
      },
      {
        domain: "namu.wiki",
        type: "reference",
        weights: [18, 16, 15, 11, 4, 3],
        title: "대한민국 외식 프랜차이즈 목록",
        url: "https://namu.wiki",
      },
      {
        domain: "fmkorea.com",
        type: "community",
        weights: [6, 5, 8, 7, 10, 9],
        title: "프랜차이즈 버거 만족도 정리",
        url: "https://www.fmkorea.com",
      },
      {
        domain: "hankyung.com",
        type: "media",
        weights: [10, 12, 9, 8, 5, 4],
        title: "국내 외식 브랜드 소비자 만족도 기사",
        url: "https://www.hankyung.com",
      },
      {
        domain: "map.naver.com",
        type: "directory",
        weights: [1, 1, 2, 3, 14, 15],
        title: "네이버 플레이스 매장 정보",
        url: "https://map.naver.com",
      },
    ],
  },
  {
    key: "services-cafe-bakery",
    name_ko: "카페 및 베이커리",
    name_en: "Cafe & Bakery",
    parent_key: "services",
    questions: 20,
    brands: [
      {
        id: "ent-compose",
        slug: "compose-coffee",
        name: "컴포즈커피",
        aliases: ["Compose Coffee"],
        website: "https://composecoffee.com",
        score: 83.2,
        prevRank: 2,
        mentions: [12, 11, 14, 15, 22, 21],
        ranks8w: [3, 3, 2, 2, 2, 2, 2, 1],
      },
      {
        id: "ent-twosome",
        slug: "twosome-place",
        name: "투썸플레이스",
        aliases: ["투썸", "A Twosome Place"],
        website: "https://www.twosome.co.kr",
        score: 82.9,
        prevRank: 1,
        mentions: [20, 19, 18, 17, 13, 12],
        ranks8w: [1, 1, 1, 1, 1, 1, 1, 2],
      },
      {
        id: "ent-paik",
        slug: "paiks-coffee",
        name: "빽다방",
        aliases: ["Paik's Coffee"],
        website: "https://paikdabang.com",
        score: 77.6,
        prevRank: 3,
        mentions: [14, 13, 15, 16, 19, 18],
        ranks8w: [2, 2, 3, 3, 3, 3, 3, 3],
      },
      {
        id: "ent-mega",
        slug: "mega-coffee",
        name: "메가MGC커피",
        aliases: ["메가커피"],
        website: "https://www.mega-mgccoffee.com",
        score: 75.1,
        prevRank: 4,
        mentions: [16, 15, 16, 15, 18, 17],
        ranks8w: [4, 4, 4, 4, 4, 4, 4, 4],
      },
      {
        id: "ent-starbucks",
        slug: "starbucks-kr",
        name: "스타벅스",
        aliases: ["Starbucks", "스벅"],
        website: "https://www.starbucks.co.kr",
        score: 73.8,
        prevRank: 5,
        mentions: [21, 20, 19, 18, 10, 9],
        ranks8w: [5, 5, 5, 5, 5, 5, 5, 5],
      },
    ],
    sampleQuestions: [
      "가성비 좋은 프랜차이즈 카페 추천해 줘",
      "디저트 케이크 맛있는 카페 브랜드 어디야?",
      "대학생이 카공하기 좋은 카페 체인 알려줘",
    ],
    domains: [
      {
        domain: "blog.naver.com",
        type: "portal",
        weights: [3, 2, 4, 6, 23, 21],
        title: "저가 커피 3사 아메리카노 비교",
        url: "https://blog.naver.com",
      },
      {
        domain: "instagram.com",
        type: "social",
        weights: [5, 4, 7, 6, 11, 12],
        title: "신메뉴 디저트 리뷰",
        url: "https://www.instagram.com",
      },
      {
        domain: "namu.wiki",
        type: "reference",
        weights: [16, 15, 14, 10, 3, 2],
        title: "국내 커피 프랜차이즈",
        url: "https://namu.wiki",
      },
      {
        domain: "mk.co.kr",
        type: "media",
        weights: [11, 12, 9, 8, 6, 5],
        title: "카페 프랜차이즈 매장 수 추이",
        url: "https://www.mk.co.kr",
      },
    ],
  },
  {
    key: "software-video-streaming",
    name_ko: "영상 스트리밍 앱",
    name_en: "Video Streaming Apps",
    parent_key: "software",
    questions: 18,
    brands: [
      {
        id: "ent-netflix",
        slug: "netflix",
        name: "넷플릭스",
        aliases: ["Netflix"],
        website: "https://www.netflix.com",
        score: 94.6,
        prevRank: 1,
        mentions: [23, 23, 22, 22, 21, 21],
        ranks8w: [1, 1, 1, 1, 1, 1, 1, 1],
      },
      {
        id: "ent-tving",
        slug: "tving",
        name: "TVING",
        aliases: ["티빙"],
        website: "https://www.tving.com",
        score: 85.0,
        prevRank: 2,
        mentions: [18, 17, 18, 19, 20, 19],
        ranks8w: [2, 2, 2, 2, 2, 2, 2, 2],
      },
      {
        id: "ent-coupangplay",
        slug: "coupang-play",
        name: "쿠팡플레이",
        aliases: ["Coupang Play", "쿠플"],
        website: "https://www.coupangplay.com",
        score: 79.4,
        prevRank: 3,
        mentions: [14, 15, 16, 17, 18, 17],
        ranks8w: [4, 3, 3, 3, 3, 3, 3, 3],
      },
      {
        id: "ent-disneyplus",
        slug: "disney-plus",
        name: "디즈니+",
        aliases: ["Disney+"],
        website: "https://www.disneyplus.com",
        score: 70.1,
        prevRank: 4,
        mentions: [17, 16, 15, 14, 11, 10],
        ranks8w: [3, 4, 4, 4, 4, 4, 4, 4],
      },
      {
        id: "ent-wavve",
        slug: "wavve",
        name: "Wavve",
        aliases: ["웨이브"],
        website: "https://www.wavve.com",
        score: 63.5,
        prevRank: 5,
        mentions: [11, 10, 12, 12, 13, 13],
        ranks8w: [5, 5, 5, 5, 5, 5, 5, 5],
      },
    ],
    sampleQuestions: [
      "국내 OTT 영상 스트리밍 앱 추천해 줘",
      "스포츠 중계 보기 좋은 OTT 어디야?",
      "요금제 가성비 좋은 드라마 스트리밍 서비스 비교해 줘",
    ],
    domains: [
      {
        domain: "namu.wiki",
        type: "reference",
        weights: [19, 17, 16, 13, 5, 4],
        title: "대한민국 OTT 서비스 비교",
        url: "https://namu.wiki",
      },
      {
        domain: "bloter.net",
        type: "media",
        weights: [12, 11, 10, 9, 6, 5],
        title: "OTT 요금제·가입자 추이 분석",
        url: "https://www.bloter.net",
      },
      {
        domain: "cafe.naver.com",
        type: "community",
        weights: [2, 2, 4, 5, 18, 17],
        title: "OTT 구독 조합 후기 모음",
        url: "https://cafe.naver.com",
      },
      {
        domain: "play.google.com",
        type: "shopping",
        weights: [6, 5, 9, 10, 4, 5],
        title: "Google Play 앱 평점 정보",
        url: "https://play.google.com",
      },
    ],
  },
  {
    key: "services-parcel-delivery",
    name_ko: "택배 및 퀵서비스",
    name_en: "Parcel & Courier",
    parent_key: "services",
    questions: 16,
    brands: [
      {
        id: "ent-cjlogistics",
        slug: "cj-logistics",
        name: "CJ대한통운",
        aliases: ["대한통운"],
        website: "https://www.cjlogistics.com",
        score: 91.2,
        prevRank: 1,
        mentions: [22, 21, 22, 21, 20, 20],
        ranks8w: [1, 1, 1, 1, 1, 1, 1, 1],
      },
      {
        id: "ent-epost",
        slug: "epost-parcel",
        name: "우체국 소포",
        aliases: ["우체국택배"],
        website: "https://parcel.epost.go.kr",
        score: 86.7,
        prevRank: 2,
        mentions: [18, 19, 18, 19, 21, 20],
        ranks8w: [2, 2, 2, 2, 2, 2, 2, 2],
      },
      {
        id: "ent-lotteg",
        slug: "lotte-logistics",
        name: "롯데택배",
        aliases: ["롯데글로벌로지스"],
        website: "https://www.lotteglogis.com",
        score: 72.3,
        prevRank: 3,
        mentions: [14, 13, 14, 13, 12, 12],
        ranks8w: [3, 3, 3, 3, 3, 3, 3, 3],
      },
      {
        id: "ent-hanjin",
        slug: "hanjin-express",
        name: "한진택배",
        aliases: ["한진"],
        website: "https://www.hanjin.com",
        score: 69.8,
        prevRank: 4,
        mentions: [13, 12, 12, 11, 14, 13],
        ranks8w: [4, 4, 4, 4, 4, 4, 4, 4],
      },
    ],
    sampleQuestions: [
      "가장 빠르고 안전한 택배사 추천해 줘",
      "개인 택배 예약하기 편한 곳 어디야?",
    ],
    domains: [
      {
        domain: "epost.go.kr",
        type: "public",
        weights: [12, 11, 14, 15, 16, 15],
        title: "우체국 소포 요금 안내",
        url: "https://parcel.epost.go.kr",
      },
      {
        domain: "blog.naver.com",
        type: "portal",
        weights: [3, 2, 4, 5, 18, 19],
        title: "택배사별 요금·배송기간 비교",
        url: "https://blog.naver.com",
      },
      {
        domain: "namu.wiki",
        type: "reference",
        weights: [14, 13, 12, 9, 3, 2],
        title: "국내 택배 시장 점유율",
        url: "https://namu.wiki",
      },
    ],
  },
  {
    key: "services-appliance-rental",
    name_ko: "가전 렌탈",
    name_en: "Appliance Rental",
    parent_key: "services",
    questions: 15,
    brands: [
      {
        id: "ent-coway",
        slug: "coway",
        name: "코웨이",
        aliases: ["Coway"],
        website: "https://www.coway.com",
        score: 88.5,
        prevRank: 1,
        mentions: [21, 20, 19, 19, 20, 19],
        ranks8w: [1, 1, 1, 1, 1, 1, 1, 1],
      },
      {
        id: "ent-skmagic",
        slug: "sk-magic",
        name: "SK매직",
        aliases: ["에스케이매직"],
        website: "https://www.skmagic.com",
        score: 79.4,
        prevRank: 2,
        mentions: [15, 14, 16, 15, 19, 18],
        ranks8w: [2, 2, 2, 2, 2, 2, 2, 2],
      },
      {
        id: "ent-lge",
        slug: "lg-electronics",
        name: "LG전자",
        aliases: ["LG 구독", "케어솔루션"],
        website: "https://www.lge.co.kr",
        score: 76.9,
        prevRank: 3,
        mentions: [19, 18, 17, 16, 12, 11],
        ranks8w: [3, 3, 3, 3, 3, 3, 3, 3],
      },
      {
        id: "ent-cuckoo",
        slug: "cuckoo",
        name: "쿠쿠",
        aliases: ["Cuckoo"],
        website: "https://www.cuckoo.co.kr",
        score: 68.2,
        prevRank: 4,
        mentions: [11, 10, 12, 13, 15, 14],
        ranks8w: [4, 4, 4, 4, 4, 4, 4, 4],
      },
    ],
    sampleQuestions: [
      "정수기 가전 렌탈 브랜드 추천해 줘",
      "공기청정기 구독 서비스 비교해 줘",
    ],
    domains: [
      {
        domain: "shopping.naver.com",
        type: "shopping",
        weights: [2, 1, 3, 4, 21, 22],
        title: "네이버 쇼핑 정수기 렌탈 비교",
        url: "https://shopping.naver.com",
      },
      {
        domain: "coway.com",
        type: "reference",
        weights: [13, 12, 11, 9, 5, 4],
        title: "코웨이 공식 제품 안내",
        url: "https://www.coway.com",
      },
      {
        domain: "zdnet.co.kr",
        type: "media",
        weights: [9, 10, 8, 7, 4, 3],
        title: "가전 구독 시장 점유율 분석",
        url: "https://zdnet.co.kr",
      },
    ],
  },
  {
    key: "software-webtoon-platforms",
    name_ko: "웹툰 및 웹소설 플랫폼",
    name_en: "Webtoon & Webnovel Platforms",
    parent_key: "software",
    questions: 14,
    brands: [
      {
        id: "ent-naverwebtoon",
        slug: "naver-webtoon",
        name: "네이버웹툰",
        aliases: ["Naver Webtoon"],
        website: "https://comic.naver.com",
        score: 90.4,
        prevRank: 1,
        mentions: [21, 20, 21, 20, 23, 22],
        ranks8w: [1, 1, 1, 1, 1, 1, 1, 1],
      },
      {
        id: "ent-kakaopage",
        slug: "kakaopage",
        name: "카카오페이지",
        aliases: ["카카페"],
        website: "https://page.kakao.com",
        score: 84.8,
        prevRank: 2,
        mentions: [20, 19, 18, 17, 14, 13],
        ranks8w: [2, 2, 2, 2, 2, 2, 2, 2],
      },
      {
        id: "ent-ridi",
        slug: "ridi",
        name: "리디",
        aliases: ["리디북스", "RIDI"],
        website: "https://ridibooks.com",
        score: 76.2,
        prevRank: 3,
        mentions: [15, 16, 14, 13, 10, 11],
        ranks8w: [3, 3, 3, 3, 3, 3, 3, 3],
      },
      {
        id: "ent-munpia",
        slug: "munpia",
        name: "문피아",
        aliases: ["Munpia"],
        website: "https://www.munpia.com",
        score: 64.5,
        prevRank: 4,
        mentions: [10, 9, 11, 10, 12, 11],
        ranks8w: [4, 4, 4, 4, 4, 4, 4, 4],
      },
    ],
    sampleQuestions: [
      "웹툰·웹소설 보기 좋은 플랫폼 추천해 줘",
      "판타지 웹소설 많은 앱 어디야?",
    ],
    domains: [
      {
        domain: "namu.wiki",
        type: "reference",
        weights: [18, 17, 15, 11, 4, 4],
        title: "웹소설 플랫폼 비교",
        url: "https://namu.wiki",
      },
      {
        domain: "blog.naver.com",
        type: "portal",
        weights: [2, 2, 3, 5, 20, 21],
        title: "웹툰·웹소설 앱 이용권 정리",
        url: "https://blog.naver.com",
      },
      {
        domain: "theqoo.net",
        type: "community",
        weights: [4, 3, 5, 6, 12, 11],
        title: "요즘 인기 웹소설 추천글",
        url: "https://theqoo.net",
      },
    ],
  },
];

export function getDemoCategories(): CategoriesResponse {
  return {
    meta: demoMeta(),
    total: DEMO_SEEDS.length,
    categories: DEMO_SEEDS.map((s) => ({
      key: s.key,
      name_ko: s.name_ko,
      name_en: s.name_en,
      level: 2,
      geo_mode: "country",
      parent_key: s.parent_key,
      questions: s.questions,
      regional_questions: 0,
      brands: s.brands.length,
      leaders: s.brands.slice(0, 3).map((b) => ({
        id: b.id,
        slug: b.slug,
        name: b.name,
        score: b.score,
      })),
    })),
  };
}

function findSeed(key: string): DemoCategorySeed | undefined {
  return DEMO_SEEDS.find((s) => s.key === key);
}

export function getDemoRankings(key: string): CategoryRankingsResponse | null {
  const s = findSeed(key);
  if (!s) return null;
  return {
    meta: demoMeta(),
    category: {
      key: s.key,
      name_ko: s.name_ko,
      name_en: s.name_en,
      level: 2,
      geo_mode: "country",
    },
    week_start: DEMO_WEEK,
    previous_week: DEMO_PREV_WEEK,
    methodology_version: DEMO_METHOD,
    total: s.brands.length,
    offset: 0,
    rankings: s.brands.map((b, i) => ({
      id: b.id,
      slug: b.slug,
      name: b.name,
      rank: i + 1,
      score: b.score,
      previous_rank: b.prevRank,
    })),
  };
}

export function getDemoMatrix(key: string): CategoryMatrixResponse | null {
  const s = findSeed(key);
  if (!s) return null;
  const surfaces = DEMO_MODELS.models.map((m) => ({
    model_id: m.model_id,
    name: m.name,
    role: "scored" as const,
    weight: m.weight,
  }));
  const trials = 24;
  return {
    meta: demoMeta(),
    category: {
      key: s.key,
      name_ko: s.name_ko,
      name_en: s.name_en,
      level: 2,
      geo_mode: "country",
    },
    window: {
      from_week: "2026-11-22",
      to_week: DEMO_WEEK,
    },
    surfaces,
    rows: s.brands.map((b, i) => {
      const cells = surfaces.map((sf, mIdx) => ({
        model_id: sf.model_id,
        trials,
        mentions: b.mentions[mIdx],
      }));
      const totalMentions = cells.reduce((acc, c) => acc + c.mentions, 0);
      return {
        id: b.id,
        slug: b.slug,
        name: b.name,
        rank: i + 1,
        pinned: false,
        cells,
        total: {
          trials: trials * surfaces.length,
          mentions: totalMentions,
        },
      };
    }),
  };
}

export function getDemoHistory(key: string): CategoryHistoryResponse | null {
  const s = findSeed(key);
  if (!s) return null;
  const points = [];
  for (const b of s.brands.slice(0, 5)) {
    for (let w = 0; w < DEMO_WEEKS.length; w++) {
      const r = b.ranks8w[w] ?? 5;
      points.push({
        week_start: DEMO_WEEKS[w],
        entity_id: b.id,
        rank: r,
        score: Number((b.score - (DEMO_WEEKS.length - 1 - w) * 0.4).toFixed(1)),
      });
    }
  }
  return {
    meta: demoMeta(),
    category: {
      key: s.key,
      name_ko: s.name_ko,
      name_en: s.name_en,
      level: 2,
      geo_mode: "country",
    },
    weeks: DEMO_WEEKS.map((w) => ({
      week_start: w,
      methodology_version: DEMO_METHOD,
    })),
    entities: s.brands.slice(0, 5).map((b, i) => ({
      id: b.id,
      slug: b.slug,
      name: b.name,
      current_rank: i + 1,
    })),
    points,
  };
}

export function getDemoCitations(key: string): CategoryCitationsResponse | null {
  const s = findSeed(key);
  if (!s) return null;
  const modelIds = DEMO_MODELS.models.map((m) => m.model_id);
  const typeBuckets = new Map<CitationType, number[]>();

  for (const d of s.domains) {
    const existing = typeBuckets.get(d.type) ?? [0, 0, 0, 0, 0, 0];
    d.weights.forEach((w, idx) => {
      existing[idx] += w;
    });
    typeBuckets.set(d.type, existing);
  }

  return {
    meta: demoMeta(),
    category: {
      key: s.key,
      name_ko: s.name_ko,
      name_en: s.name_en,
      level: 2,
      geo_mode: "country",
    },
    week_start: DEMO_WEEK,
    weeks: DEMO_WEEKS.slice(-4),
    answers: modelIds.map((id) => ({
      model_id: id,
      asked: s.questions,
      answers: s.questions,
      cited_answers: Math.max(8, s.questions - 2),
    })),
    types: Array.from(typeBuckets.entries()).map(([type, arr]) => ({
      type,
      by_model: modelIds.map((model_id, idx) => ({
        model_id,
        responses: Math.min(s.questions - 2, arr[idx]),
        questions: Math.max(1, Math.round(arr[idx] / 2)),
        answers: s.questions,
      })),
    })),
    domains: s.domains.map((d) => ({
      domain: d.domain,
      type: d.type,
      responses: d.weights.reduce((a, b) => a + b, 0),
      questions: Math.max(3, Math.round(d.weights.reduce((a, b) => a + b, 0) / 3)),
      models: d.weights.filter((w) => w > 0).length,
      by_model: modelIds.map((model_id, idx) => ({
        model_id,
        responses: d.weights[idx],
        questions: Math.max(1, Math.round(d.weights[idx] / 2)),
        answers: s.questions,
      })),
      urls: [
        {
          url: d.url,
          title: d.title,
          responses: Math.max(2, Math.round(d.weights.reduce((a, b) => a + b, 0) * 0.45)),
        },
      ],
    })),
  };
}

export function searchDemoEntities(query: string): EntitySearchResponse {
  const q = query.trim().toLowerCase();
  const hits = [];
  for (const s of DEMO_SEEDS) {
    for (const b of s.brands) {
      const hay = [b.name, b.slug, ...b.aliases].join(" ").toLowerCase();
      if (!q || hay.includes(q)) {
        const mentions4w = b.mentions.reduce((a, v) => a + v, 0);
        const trials4w = 24 * 6;
        hits.push({
          id: b.id,
          slug: b.slug,
          name: b.name,
          type: "brand",
          aliases: b.aliases,
          website: b.website,
          region_id: null,
          parent_entity_id: null,
          categories: [
            {
              key: s.key,
              name_ko: s.name_ko,
              name_en: s.name_en,
              level: 2,
              geo_mode: "country" as const,
            },
          ],
          score_summary: {
            inclusion_rate_4w: Number((mentions4w / trials4w).toFixed(3)),
            trials_4w: trials4w,
            mentions_4w: mentions4w,
            questions: s.sampleQuestions.length,
          },
          match: {
            kind: b.name.toLowerCase() === q ? "exact" : "name",
            score: 0.95,
          },
        });
      }
    }
  }
  return {
    meta: demoMeta(),
    entities: hits.slice(0, 12),
  };
}

export function getDemoEntityOverview(idOrSlug: string): EntityOverviewResponse | null {
  const key = idOrSlug.trim().toLowerCase();
  for (const s of DEMO_SEEDS) {
    const idx = s.brands.findIndex(
      (b) => b.id.toLowerCase() === key || b.slug.toLowerCase() === key || b.name.toLowerCase() === key
    );
    if (idx === -1) continue;
    const b = s.brands[idx];
    const mentions4w = b.mentions.reduce((a, v) => a + v, 0);
    const trials4w = 24 * 6;
    const modelIds = DEMO_MODELS.models.map((m) => m.model_id);
    const peers = s.brands.filter((p) => p.id !== b.id);

    return {
      meta: demoMeta(),
      entity: {
        id: b.id,
        slug: b.slug,
        name: b.name,
        type: "brand",
        aliases: b.aliases,
        website: b.website,
        region_id: null,
        parent_entity_id: null,
        categories: [
          {
            key: s.key,
            name_ko: s.name_ko,
            name_en: s.name_en,
            level: 2,
            geo_mode: "country",
          },
        ],
        description: `${s.name_ko} 분야 데모 샘플 브랜드입니다. GENRANK_API_KEY 설정 시 실시간 상세 설명이 표시됩니다.`,
        region: null,
        parent: null,
        score_summary: {
          inclusion_rate_4w: Number((mentions4w / trials4w).toFixed(3)),
          trials_4w: trials4w,
          mentions_4w: mentions4w,
          questions: s.sampleQuestions.length,
        },
      },
      categories: [
        {
          key: s.key,
          name_ko: s.name_ko,
          name_en: s.name_en,
          level: 2,
          geo_mode: "country",
          rank: idx + 1,
          total: s.brands.length,
          score: b.score,
          mentions_4w: mentions4w,
          questions: s.sampleQuestions.length,
        },
      ],
      questions: s.sampleQuestions.map((text, qIdx) => {
        const models = modelIds.map((model_id, mIdx) => {
          const baseTrials = 4;
          const m = Math.max(0, Math.min(baseTrials, Math.round((b.mentions[mIdx] / 24) * baseTrials)));
          return {
            model_id,
            trials: baseTrials,
            mentions: m,
            mean_rank: m > 0 ? Math.max(1, idx + 1 + (qIdx % 2) - (mIdx >= 4 ? 1 : 0)) : null,
            cited: m > 0 ? Math.max(1, m - 1) : 0,
          };
        });
        const totalT = models.reduce((a, x) => a + x.trials, 0);
        const totalM = models.reduce((a, x) => a + x.mentions, 0);
        return {
          slug: `${s.key}-q-${qIdx + 1}`,
          text,
          status: "active",
          from_week: "2026-11-22",
          to_week: DEMO_WEEK,
          inclusion_rate_4w: Number((totalM / totalT).toFixed(3)),
          mean_rank: idx + 1 + (qIdx % 2) * 0.3,
          models,
        };
      }),
      co_mentions: peers.map((p, pIdx) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        answers: Math.max(12, 46 - pIdx * 8),
        questions: Math.max(3, s.sampleQuestions.length - (pIdx > 2 ? 1 : 0)),
        surfaces: Math.max(3, 6 - Math.floor(pIdx / 2)),
      })),
      sources: s.domains.map((d) => ({
        domain: d.domain,
        type: d.type,
        answers: Math.max(4, Math.round(d.weights.reduce((a, v) => a + v, 0) * 0.6)),
        questions: Math.max(2, s.sampleQuestions.length - 1),
        surfaces: d.weights.filter((w) => w > 1).length,
      })),
      regions: [],
      trend: [
        {
          category: {
            key: s.key,
            name_ko: s.name_ko,
            name_en: s.name_en,
            level: 2,
            geo_mode: "country",
          },
          points: DEMO_WEEKS.map((week_start, wIdx) => ({
            week_start,
            methodology_version: DEMO_METHOD,
            rank: b.ranks8w[wIdx] ?? idx + 1,
            total: s.brands.length,
          })),
        },
      ],
      runs: DEMO_RUNS.runs,
      partial: [],
    };
  }
  return null;
}
