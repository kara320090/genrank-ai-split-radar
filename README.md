# 타워 못 들어가요 · AI가 추천한 도심차, 우리 건물 기계식 주차장에 들어갈까?

신차 구매·전시장 방문 전, **GenRank.com AI가 추천한 전기차·SUV·세단 45종**을 **대한민국 국토교통부 주차장법 시행규칙 제16조의2 기계식 주차장 법정 규격** 및 **제조사 국내 공식 제원표(mm/kg)**와 즉시 대조해 진입 가능 여부를 판정합니다.

**실행 방법**　Node.js 22에서 `npm ci` 후 `.env.local`에 `GENRANK_API_KEY`를 설정하고 `npm run dev` → `http://localhost:3000`을 엽니다. 프로덕션 API 클라이언트([lib/genrank-client.ts](lib/genrank-client.ts))는 하드코딩된 예시 데이터로 폴백하지 않으며, 키 누락·장애 시 오류와 `다시 시도` 버튼을 표시합니다. `npm test`, `npm run typecheck`, `npm run build`로 검증합니다.

**GenRank.com API v2**　`GET /api/v2/categories/{key}/matrix` (`products-vehicles-ev`, `products-vehicles-suvs`, `products-vehicles-cars`)로 상위 15종씩 총 45대의 AI 서비스별 언급 수·시도 수·언급률을 읽고, `GET /api/v2/entities/{id}/overview`로 실제 추천 질문(`도심용 소형 전기차 추천해 줘`, `소형 SUV 추천해 줘`, `고급 세단 추천해 줘` 등)을 연결합니다. `GET /api/v2/models` · `/api/v2/runs` · `/api/v2/categories`와 분야별 `/rankings`, `/history`, `/citations`, `/api/v2/entities/search`도 서버에서 6시간 캐시(`unstable_cache`, ETag 304 재검증)와 함께 사용합니다. API 키는 서버 환경 변수에서만 읽습니다.

[라이브 서비스 열기](https://genrank-ai-split-radar.vercel.app/) · [시연 영상 (MP4)](https://genrank-ai-split-radar.vercel.app/demo-tower.mp4) · [전기차 원문](https://www.genrank.com/ko-kr/c/products-vehicles-ev) · [SUV 원문](https://www.genrank.com/ko-kr/c/products-vehicles-suvs) · [승용차·세단 원문](https://www.genrank.com/ko-kr/c/products-vehicles-cars)

## 이번 주 실측 발견 (2026-11-29 ~ 2026-12-20 · 4주 누적)

- **전기차 상위 15대** → 구형 오피스텔·상가 **중형 기계식**(전장 5,050 × 전폭 1,900 × 전고 1,550mm · 1,850kg) **진입 불가 13대 · 통과 단 2대 (13%)** (`기아 EV3` 전고 `+10mm`, `현대 캐스퍼 일렉트릭` 전고 `+25mm`, `테슬라 Model Y` 전폭·전고·중량 3개 항목 초과 / 통과 대안: `현대 아이오닉 6`, `Tesla Model 3`)
- **SUV·크로스오버 상위 15대** → 중형 기계식 **진입 불가 14대 · 통과 단 1대 (7%)**. `Kia EV9`(2,550kg)는 2024년 8월 개정 대형 EV 완화 규격(2,350kg)마저 `+200kg` 초과
- **승용차·세단 상위 15대** → 중형 기계식 **진입 불가 5대 · 통과 10대 (67%)** (`BMW 5시리즈` 전장 `+10mm`, `기아 K8` 5,050mm 경계 턱걸이 주의)

<img src="docs/tower-home.jpg" alt="타워 못 들어가요 데스크톱 첫 화면 — 전기차 15대 중 중형 기계식 진입 불가 13대와 CAD 단면도" width="76%"> <img src="docs/tower-mobile.jpg" alt="390px 모바일 화면 — 단면도·4축 판정 카드·대안 차종" width="20%">

## 핵심 기능과 즉시 이어지는 행동

1. **법정 4종 프리셋 + 내 건물 표지판 직접 입력**: 중형(1,850kg) / 대형 승용(2,200kg) / 대형 SUV(1,900mm) / 2024 개정 대형(2,350kg) 전환, `전장·전폭·전고·중량` 직접 입력(`localStorage` 저장), `루프랙(+80mm)` · `사이드미러 펼침(+220mm)` · `롱레인지/AWD 트림` 토글 즉시 재판정.
2. **실측 CAD 단면도 SVG + 하중 계기판**: [PalletDiagram.tsx](components/PalletDiagram.tsx)가 정면도(전폭×전고)·측면도(전장×전고)와 공차중량 계기판을 mm/kg 비율로 렌더링해 초과 구간을 적색으로 표시합니다.
3. **통과 대안 · 확인 문자 · 1쪽 A4 PDF · 일정(.ics)**: 진입 불가 판정 시 같은 분야에서 통과하는 AI 추천 대안으로 바로 전환하고, 관리실·딜러 확인 문자 복사, **1쪽 A4 제원 확인 카드 PDF**(`/sheets/tower/[분야]/[규격]/[차종]`, [lib/tower-pdf.ts](lib/tower-pdf.ts)), 시승·주차 확인 일정(`.ics`) 다운로드로 이어집니다.
4. **차종별 개별 SSR 주소 & 검색 노출**: `/`, `/tower/[분야]`(3종), `/car/[분야]/[차종]`(45종), `/question/[id]/[slug]`(상위 추천 질문)마다 고유 제목·설명·canonical·1200×630 동적 OG 이미지를 제공합니다(`/sitemap.xml` **64개 URL**, `/sheets/`·`/api/`·`/replay/`만 `robots.txt`/`noindex` 제외).
5. **목록에 없는 차 직접 판정 + 명시적 오류 복구**: 어떤 차종이든 전장·전폭·전고·중량을 입력해 단면도로 판정할 수 있으며, `실측 API 동기화` 버튼으로 3초 지연·빈 결과·503 API 오류 시 기존 판정을 유지한 채 `다시 시도` 복구 UI를 표시합니다.

<img src="docs/tower-car-detail.jpg" alt="기아 EV3 차종별 SSR 상세 페이지 — 법정 주차장 4종 매트릭스" width="48%"> <img src="docs/tower-pdf.jpg" alt="실측 데이터로 즉시 생성된 1쪽 A4 제원 확인 카드 PDF" width="48%">

## 예외 처리와 반응형 설계

- 아스팔트 먹색(`#141a1d`)·안전 황색(`#f59e0b`)·경고 적색(`#b91c1c`)·통과 청록(`#0f766e`)의 주차 표지판 시각 체계를 적용해 흔한 AI 대시보드 패턴을 배제했습니다.
- 860px/600px 브레이크포인트로 390px 모바일에서 1열 카드·44px 이상 터치 타깃으로 전환되며, 가로 스크롤 넘침 없이 단면도와 판정표를 읽을 수 있습니다([app/tower.css](app/tower.css)).

<img src="docs/tower-error.jpg" alt="실측 API 503 오류 안내와 다시 시도 복구 UI 및 15대 전체 판정표" width="84%">

## 근거 출처 및 테스트

- 추천 데이터: **GenRank.com API v2** (`2026-11-29 ~ 2026-12-20 · 4주 누적`, 모든 행에 측정 주·브랜드 원문·질문 원문 링크)
- 법령 기준: 국토교통부 **주차장법 시행규칙 제16조의2** (기계식주차장 규모 및 구조기준, 2024.08 전기차 하중 완화 개정 반영)
- 차량 제원: 현대자동차·기아·제네시스·테슬라코리아·BMW코리아·볼보자동차코리아·메르세데스-벤츠코리아·한국GM·BYD 공식 카탈로그 기준(옵션 및 실제 타워 허용 오차에 따라 현장 결과는 달라질 수 있습니다.)
- 자동 테스트: `tests/tower.test.ts` 포함 **14개 파일 92개 테스트 통과** (`npm test`), `tsc --noEmit` 오류 0건, `next build` 통과.

[기존 보도자료 교정실·추리 수업 아카이브 및 API 상세](docs/EDITOR.md)
