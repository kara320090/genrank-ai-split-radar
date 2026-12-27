# 책상 불빛 · 지금 이 책상, AI가 권한 스탠드 켜면 눈이 편할까?

밤 10시 공부나 작업을 시작하려는 사람이, AI가 권한 스탠드를 지금 내 방 밝기에서 켜면 눈이 편할지 **카메라로 바로 재 보고**, **3:1 눈부심 대비(KS A 3011)**와 **조치 방법**, **재측정 일정(.ics)**, **1장 점검표(PDF)**까지 이어서 확인하는 웹 도구입니다.

- 배포 주소: https://genrank-ai-split-radar.vercel.app
- 시연 영상: https://genrank-ai-split-radar.vercel.app/demo-light.mp4 (43초, 한국어 음성, 0.73 MB)
- 기준 데이터: GenRank.com API v2 `products-home-lighting` (측정 주 `2026-12-27`, `2026-12-06 ~ 2026-12-27 · 4주 누적`, 562개 브랜드, 질문 8개, AI 응답 48건)

---

## 실제 데이터에서 찾은 것 (`2026-12-27` 측정 주 · 48건)

GenRank.com `products-home-lighting` 질문 8개의 실제 AI 응답 48건을 전수 점검했습니다.

| 질문 | 응답 | KS A 3011 언급 | 3:1 눈부심 경고 | 구체적 `lux` 수치 | 구체적 `K` 수치 |
|---|---:|---:|---:|---:|---:|
| 눈 안 아픈 공부용 스탠드 추천해 줘 (`home-lighting-best-desk-lamp`) | 6 | **0 / 6** | **0 / 6** | **2 / 6** | **2 / 6** |
| LED 거실등 추천해 줘 (`home-lighting-best-ceiling-light`) | 6 | 0 / 6 | 0 / 6 | 0 / 6 | 4 / 6 |
| 식탁 펜던트 조명 추천해 줘 (`home-lighting-best-dining-light`) | 6 | 0 / 6 | 0 / 6 | 0 / 6 | 3 / 6 |
| 침실 무드등 괜찮은 거 추천해 줘 (`home-lighting-best-mood-light`) | 6 | 0 / 6 | 0 / 6 | 0 / 6 | 4 / 6 |
| 가성비 좋은 조명은? (`budget-friendly-home-lighting-options-ko`) | 6 | 0 / 6 | 0 / 6 | 0 / 6 | 1 / 6 |
| 가성비 좋은 T5 LED 간접조명 뭐 있어? (`home-lighting-transactional-indirect-lighting`) | 6 | 0 / 6 | 0 / 6 | 0 / 6 | 3 / 6 |
| 거실 장스탠드 예쁜 브랜드 추천해 줘 (`home-lighting-best-floor-lamp`) | 6 | 0 / 6 | 0 / 6 | 0 / 6 | 0 / 6 |
| 스마트홈에 가장 좋은 스마트 조명은? (`smart-lighting-products-smart-home-ko`) | 6 | 0 / 6 | 0 / 6 | 0 / 6 | 1 / 6 |
| **합계** | **48** | **0 / 48** | **0 / 48** | **2 / 48** | **18 / 48** |

`home-lighting-best-desk-lamp` AI별 점검:
- **ChatGPT (`openai/gpt-6-luna`)**: `500룩스` 언급, KS·3:1 대비·색온도 수치 없음
- **Naver AI 브리핑 (`serpapi/naver-ai-overview`)**: `500럭스`, `4000K` 언급, KS·3:1 대비 없음
- **Gemini (`google/gemini-3.5-flash-lite`)**: `5000K` 언급, KS·3:1 대비·lux 수치 없음
- **Claude (`anthropic/claude-haiku-5.5`)**, **Google AI Overviews (`serpapi/google-ai-overview`)**, **Naver AI 탭 (`serpapi/naver-ai-mode`)**: KS·3:1 대비·lux 수치·색온도(K) 모두 없음

같은 스탠드라도 불 끈 방(35 lx)에서 **벤큐 WiT**를 40 cm 높이로 켜면 책상은 약 `985 lx`로 밝지만 책상:방 대비가 **`28.1:1`**(KS 3:1 한도 초과)이 됩니다. 반대로 방 배경등을 켜고 높이를 52 cm로 조절하면 눈부심 없이 편안한 범위에 들어옵니다.

---

## 화면 미리보기

| 데스크톱 첫 화면 (1440×900) | 휴대폰 첫 화면 (390×844) |
|---|---|
| ![데스크톱 첫 화면](docs/light-home.jpg) | ![휴대폰 첫 화면](docs/light-mobile.jpg) |

| 어두운 방 눈부심 재현 (`28.1:1`) | 조명 상세 판정 (`/lamp/[slug]`) | 1장 점검표 PDF (`/sheets/lamp/[slug]`) |
|---|---|---|
| ![눈부심 재현](docs/light-glare.jpg) | ![상세 화면](docs/light-detail.jpg) | ![PDF 점검표](docs/light-pdf.jpg) |

---

## 휴대폰 화면과 디자인 (`app/phone.css`)

첫 화면(`/` )은 비교 리포트나 HTML 표(`<table>`)를 두지 않고 **판정 → 스탠드 높이 그림(SVG) → 수치 3칸 → 카메라 측정·담아 두기** 순서로 바로 쓰는 단일 도구로 구성했습니다.

- 색 토큰: 종이 바탕 `#f7f4ed`, 카드 `#fffdf8`, 본문 `#1a1816`, 보조 `#57534e`, 구분선 `#dfd7c8`, 경고 `#b45309`, 통과 `#0f766e`, 부족 `#b91c1c`
- 장식 배제: CSS 그라데이션·유리 효과·이모지·좌측 색 띠 카드·HTML `<table>` 0개 (SVG 빛 원뿔도 단색 투명 레이어로 표현)
- 타이포·터치: `Pretendard`, `word-break: keep-all`, `overflow-x: clip`, 모든 버튼 `min-height: 44px`, 모든 입력 `font-size: 16px`, 단일 열 기본 + `@media (min-width: 900px)` 2열 전환

### 실측 7개 너비 검증 (`tests/phone.mjs`, Chromium)

| 너비(px) | 높이(px) | 가로 넘침 | 최소 버튼 높이 | 최소 입력 글꼴 | `<table>` 수 | 전체 높이 |
|---:|---:|---:|---:|---:|---:|---:|
| 320 | 844 | **0 px** | 44 px | 16 px | 0 | 3512 px |
| 360 | 844 | **0 px** | 44 px | 16 px | 0 | 3420 px |
| 390 | 844 | **0 px** | 44 px | 16 px | 0 | 3212 px |
| 412 | 844 | **0 px** | 44 px | 16 px | 0 | 3077 px |
| 768 | 900 | **0 px** | 44 px | 16 px | 0 | 2385 px |
| 1024 | 900 | **0 px** | 44 px | 16 px | 0 | 1982 px |
| 1440 | 900 | **0 px** | 44 px | 16 px | 0 | 1858 px |

### `390×844` 첫 화면 요소 Y 좌표 (스크롤 없이 핵심 도구 수납)

- 상단바 (`.dl-topbar`): `16 ~ 85 px` (높이 `69 px`)
- 제목 (`.dl-title`): `101 ~ 165 px` (높이 `64 px`)
- 판정 카드 (`.dl-verdict`): `228 ~ 412 px` (높이 `184 px`)
- 스탠드 높이 SVG (`.dl-stage-wrap`): `426 ~ 606 px` (높이 `180 px`)
- 핵심 수치 3칸 (`.dl-metrics-strip`): `618 ~ 681 px` (높이 `63 px`)
- 주요 버튼 2개 (`.dl-actions-primary`): `695 ~ 791 px` (높이 `96 px`)

---

## GenRank.com API v2 사용 경로와 캐시

API 키(`GENRANK_API_KEY`)는 서버 환경 변수에서만 읽고 브라우저 번들로 내보내지 않습니다. 예시·가짜 데이터 폴백은 없습니다.

| 호출 경로 (`https://www.genrank.com/api/v2`) | 용도 | 캐시 |
|---|---|---|
| `GET /runs?language=ko&scope=national&weeks=4` | 측정 주차 확인 | 30분 / ETag `304` |
| `GET /categories/products-home-lighting/rankings?language=ko&limit=20` | 조명 상위 브랜드·순위 | 6시간 / ETag `304` |
| `GET /categories/products-home-lighting/questions?language=ko&limit=30` | 조명 질문 8개 목록 | 6시간 / ETag `304` |
| `GET /categories/products-home-lighting/matrix?language=ko&limit=15` | 4주 AI별 언급 집계 | 6시간 / ETag `304` |
| `GET /questions/results?slugs=...&language=ko` | 질문 8개 응답 48건 원문 점검 | 6시간 / ETag `304` |
| `GET /questions/{slug}/results?language=ko` | 질문별 상세 원문 (`/question/[slug]`) | 6시간 / ETag `304` |
| `GET /entities/{id}/overview?language=ko` | 조명별 상세 언급 기록 (`/lamp/[slug]`) | 6시간 / ETag `304` |

---

## 검색 노출 경로 (SSR 첫 HTML · 고유 메타·OG)

| 경로 | SSR HTML 크기 | 고유 `og:image` | 원문 링크 |
|---|---:|---|---|
| `/` | 44,963 B | `/share/home` (`200 image/png`) | 조명 카테고리·공부용 스탠드 질문·선택 브랜드 |
| `/lamp/[slug]` | 27,233 B | `/share/lamp/[slug]` (`200 image/png`) | `genrank.com/ko-kr/e/[slug]` |
| `/question/[slug]` | 32,899 B | `/share/q/[slug]` (`200 image/png`) | `genrank.com/ko-kr/q/[slug]` |
| `/room/[goal]` | 29,299 B | `/share/room/[goal]` (`200 image/png`) | `study` / `work` / `sleep` 기준별 목록 |
| `/sitemap.xml`, `/robots.txt` | 동적 생성 | — | `/api/`, `/sheets/`만 제외, 전체 색인 허용 |

---

## 오류·지연·빈 응답 처리

| 상황 | 화면 동작 |
|---|---|
| `GENRANK_API_KEY` 미설정 / API 장애 | 예시 데이터로 대신 보여주지 않고 안내 문구 + `다시 불러오기` + GenRank 원문 링크 표시 (`app/page.tsx`) |
| 3초 이상 응답 지연 | `loading.tsx` 및 `실측 API 다시 확인` 버튼에서 3초 초과 지연 안내 |
| 빈 응답 | `돌아온 조명 항목이 비어 있습니다` 안내와 재시도 버튼 |
| `429` / `503` / 네트워크 실패 | 이전 정상 캐시가 있으면 유지(`stale: true`), 없으면 오류 안내 및 `Retry-After` 반영 |
| 카메라 권한 거부·미지원 | 사진 외부 전송 없이 로컬 평균 밝기/색온도(McCamy 근사식)만 읽으며, 거부 시 방 밝기 프리셋 버튼으로 즉시 대체 |

---

## 한계

- 스마트폰 카메라는 자동 노출 보정이 걸리므로 절대 조도계가 아니라 실내 밝기·색온도의 상대 추정값으로만 사용합니다.
- 광학 사양이 아직 등록되지 않은 조명은 일반 LED 탁상 조명 기준(`40cm 520 lx · 4000K`)을 명시해 계산합니다.
- KS A 3011 3:1 대비는 방 배경 조도와 스탠드 중심 조도 기반의 단순 모델이며 실제 책상 반사율은 반영하지 않습니다.

---

## 로컬 실행 및 검증

```bash
npm install
# .env.local에 GENRANK_API_KEY=... 설정 (저장소에 커밋 금지)
npm run dev

npm run typecheck
npm test          # Vitest 17개 단위 테스트 (광학·McCamy·3:1 대비·응답 점검·ICS·PDF·CSS)
npm run build
```

출처: GenRank.com
