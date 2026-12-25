# 이렇게 들려요 · 부모님 귀로 먼저 들어 보는 AI 추천 보청기

AI가 추천한 보청기나 음성증폭기를 결제하기 전에, **‘부모님 귀 10초 받아쓰기’**로 노인성 고주파 난청 귀·공산품 음성증폭기·맞춤 피팅 보청기 소리를 내 귀로 직접 비교하고, **GenRank.com API v2 4주 누적 실제 AI 답변 104편 원문**에서 빠진 핵심 사실(고주파 자음 손실·국민건강보험 급여 최대 131만 원·음성증폭기/해외 OTC 혼입)을 확인하는 서비스입니다.

**실행 방법**　Node.js 22에서 `npm ci` 후 `.env.local`에 `GENRANK_API_KEY`를 설정하고 `npm run dev` → `http://localhost:3000`을 엽니다. 프로덕션 클라이언트([lib/genrank-client.ts](lib/genrank-client.ts))는 예시 데이터 폴백 없이 실측 API만 호출합니다. `npm run typecheck`, `npm test`, `npm run build`로 검증합니다.

**GenRank.com API v2 경로**　`GET /api/v2/runs` · `GET /api/v2/categories/products-health-hearing/questions` · `GET /api/v2/categories/products-health-hearing/matrix` · `GET /api/v2/questions/results` · `GET /api/v2/questions/{slug}/results` (직전 3주 포함 4주 누적 104편) · `GET /api/v2/entities/{id}/overview`. 서버에서 6시간 캐시(`unstable_cache`, ETag `304` 재검증)하며 API 키는 서버 환경 변수에서만 읽습니다.

[라이브 서비스 열기](https://genrank-ai-split-radar.vercel.app/) · [시연 영상 (소리 포함 MP4)](https://genrank-ai-split-radar.vercel.app/demo-hearing.mp4) · [보청기 카테고리 원문](https://www.genrank.com/ko-kr/c/products-health-hearing) · [대표 질문 원문](https://www.genrank.com/ko-kr/q/health-hearing-best-general-2)

## 4주 누적 실측 발견 (`2026-11-29 ~ 2026-12-20` · 실제 AI 답변 104편)

- **급여 안내 없이 공산품 음성증폭기·해외 OTC를 섞은 답변: `30 / 104편` (`28.8%`)** → 그대로 구매 시 **국민건강보험 급여 최대 131만 원 지원 누락 위험**. (`Naver AI Tab` **`15/16편`**, `Claude Haiku 5.5` **`12/16편`**, `Naver AI Briefing` `2/16편`, `Google AI Overviews` `1/16편`).
- **고주파 자음(`ㅅ·ㅊ·ㅌ`) 손실 설명 누락: `96 / 104편` (`92.3%`, 단 `8편`만 설명)** — `GPT-6 Luna`(`16/16`), `Claude Haiku 5.5`(`16/16`), `Naver AI Tab`(`16/16`), `Microsoft Copilot`(`4/4`), `Google AI Mode`(`4/4`) 모두 `100%` 누락. `2026-11-29` 주간에는 `32편 중 0편`.
- **건강보험 급여 금액(117.9만~131만 원) 명시 누락: `83 / 104편` (`79.8%`, 단 `21편`만 명시)** — `Claude Haiku 5.5`·`Naver AI Tab` 각 `16/16편(100%)` 누락.
- **주차별 추이**: `2026-11-29`(32편 · 고주파 `0` · 급여 `7` · 증폭기 `6`) → `12-06`(24편 · `2` · `5` · `8`) → `12-13`(24편 · `4` · `4` · `6`) → `12-20`(24편 · `2` · `5` · `7`).

<img src="docs/hearing-home.jpg" alt="이렇게 들려요 데스크톱 첫 화면 — 10초 부모님 귀 받아쓰기 퀴즈와 4가지 청취 모드" width="76%"> <img src="docs/hearing-mobile.jpg" alt="390px 모바일 화면 — keep-all 줄바꿈, 가로 넘침 0px, 버튼 높이 48px" width="20%">

## 핵심 기능과 재방문 흐름

1. **10초 부모님 귀 받아쓰기 + 내 목소리 3초 비교**: 첫 화면에서 `[① 부모님 귀 소리로 10초 듣기]`를 누르고 고주파 자음(`ㅅ·ㅊ·ㅌ`) 빈칸 3개를 직접 골라 맞힌 뒤 **정상 귀 / 부모님 귀(55dB) / AI 추천 공산품 음성증폭기 / 맞춤 피팅 보청기**를 실시간 전환합니다([HearingLab.tsx](components/HearingLab.tsx), [AudiogramCanvas.tsx](components/AudiogramCanvas.tsx)). `[내 목소리 3초 말하기]`는 기기 안에서만 필터링되며 서버로 전송되지 않습니다.
2. **4주 104편 원문 실측 & 모든 행 원문 링크**: AI 서비스별 누락률·급여 손실 위험표, 주차별 추이표, 질문별·브랜드별 실제 답변 발췌 옆에 **`GenRank 질문 원문 ↗`**, **브랜드 상세(`/aid/[slug]`) + `(원문↗)`**, **출처 도메인 링크**와 **측정 주**를 함께 표시합니다.
3. **관심 브랜드 추적 & 30일 적응 일지 (재방문 루프)**: 브랜드 15종 `[관심 담기]`(`localStorage`)로 다음 일요일 측정 주 방문 시 **언급률 변동(`%p`)**을 상단 배너에서 자동 비교하고, **30일 보청기 적응 일지(1·2·4주차 체크)**, **국민건강보험 급여 계산기(최대 117.9만~131만 원 / 양측 262만 원)**, **1쪽 A4 상담 카드 PDF**(`/sheets/hearing/[slug]`), **3단계 일정(`.ics`)**으로 이어집니다.

<img src="docs/hearing-audit.jpg" alt="4주 주차별 추이 및 모든 행에 GenRank 원문 링크가 붙은 실측 답변 목록" width="54%"> <img src="docs/hearing-pdf.jpg" alt="4주 104편 실측과 131만 원 급여 손실 주의가 담긴 1쪽 A4 상담 카드 PDF" width="42%">

## 디자인 시스템 · 모바일 390px 실측

- 전용 색상 토큰([app/hearing.css](app/hearing.css)): 임상 종이 바탕 `--hl-paper: #f9f6f0`, 카드 `--hl-card: #fffdf9`, 먹색 `--hl-ink: #1c1917`, 청록 `--hl-teal: #0f766e`, 테라코타 경고 `--hl-alert: #c2410c`. 그라데이션·이모지·박스 격자 없음.
- 서체 및 반응형: `Pretendard` + `word-break: keep-all`, `@media (max-width: 768px)` 및 `@media (max-width: 480px)`.
- **Playwright 390×844 실측**: `scrollWidth=390 / innerWidth=390`(**가로 넘침 `0px`**), 주요 터치 버튼 최소 높이 **`48px`** (`9개 버튼 실측`).

## 검색 노출(SEO) · 페이지별 고유 메타데이터

| 경로 | 고유 `<title>` · `canonical` | 동적 OG 이미지 (`1200×630` PNG) |
|---|---|---|
| `/` | `이렇게 들려요 · 부모님 귀로 먼저 들어 보는 AI 추천 보청기` | `/share/hearing/home` |
| `/hearing/[slug]` (4개 질문) | `{질문} · AI 답변 원문 실측 \| 이렇게 들려요` | `/share/hearing/q/[slug]` |
| `/aid/[slug]` (15개 브랜드) | `{브랜드} · 보청기 AI 추천 원문 및 피팅 체크 \| 이렇게 들려요` | `/share/hearing/aid/[slug]` |
| `/hearing/category/products-health-hearing` | `보청기 상위 15종 · AI 추천 및 답변 누락 실측 \| 이렇게 들려요` | `/share/hearing/cat/products-health-hearing` |

`/sitemap.xml`(**21개 URL**), `/robots.txt`(`/api/`, `/sheets/`만 제외, 전체 색인 허용).

## 안정성 처리 위치

| 상태 | 처리 파일 및 화면 동작 |
|---|---|
| **API 오류 (503 / 429)** | [app/page.tsx](app/page.tsx), [app/error.tsx](app/error.tsx), [HearingLab.tsx](components/HearingLab.tsx) — 가짜 데이터 대체 없이 `role="alert"` 오류 안내와 `다시 시도` 버튼 표시 |
| **빈 결과 (답변 0편)** | [app/page.tsx](app/page.tsx), [app/hearing/[slug]/page.tsx](app/hearing/[slug]/page.tsx), [HearingLab.tsx](components/HearingLab.tsx) — `"아직 비어 있습니다"` 안내 및 `GenRank 원문 ↗` 링크 |
| **느린 응답 (3초 지연 / stale)** | [app/loading.tsx](app/loading.tsx)(3초 타이머 안내 + `다시 불러오기`), [HearingLab.tsx](components/HearingLab.tsx) `실측 API 다시 확인`(3초 지연 경고 + `stale` 캐시 배너) |

자동 테스트(`tests/hearing.test.ts`, `tests/genrank-client.test.ts`, `tests/public-response.test.ts`): **3개 파일 17개 테스트 통과** (`npm test`), `tsc --noEmit` 오류 0건, `next build` 통과.

<img src="docs/hearing-aid-detail.jpg" alt="Phonak 브랜드별 SSR 상세 페이지" width="76%">

## 근거 출처

- 추천·원문 데이터: **GenRank.com API v2** (`2026-11-29 ~ 2026-12-20 · 4주 누적`, 모든 행에 측정 주·원문 링크)
- 급여 기준: 국민건강보험공단 장애인 보조기기(보청기) 급여 공개 안내(기준액 편측 131만 원, 5년 1회)
- 청력 모델: ISO 7029 노인성 고주파 난청 근사 청력도(교육·상담용 참고 필터이며 의학적 진단을 대신하지 않습니다)
- 서체·PDF: Pretendard, `pdf-lib`, `@pdf-lib/fontkit`
