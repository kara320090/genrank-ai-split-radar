# 이렇게 들려요 · 부모님 귀로 먼저 들어 보는 AI 추천 보청기

AI가 추천한 보청기나 음성증폭기를 결제하기 전에, **노인성 고주파 난청 귀·공산품 음성증폭기·맞춤 피팅 보청기 소리를 내 귀로 직접 비교**하고 **GenRank.com API v2 실제 AI 답변 원문 24편**에서 빠진 핵심 정보(고주파 자음 손실·국민건강보험 급여·음성증폭기 혼입)를 확인하는 서비스입니다.

**실행 방법**　Node.js 22에서 `npm ci` 후 `.env.local`에 `GENRANK_API_KEY`를 설정하고 `npm run dev` → `http://localhost:3000`을 엽니다. 프로덕션 API 클라이언트([lib/genrank-client.ts](lib/genrank-client.ts))는 예시 데이터 폴백 없이 실측 API만 호출하며, 키 누락·빈 응답·3초 지연·API 오류를 화면에 그대로 알리고 `다시 시도` 버튼을 제공합니다. `npm run typecheck`, `npm test`, `npm run build`로 검증합니다.

**GenRank.com API v2**　`GET /api/v2/runs` · `GET /api/v2/categories/products-health-hearing/questions` · `GET /api/v2/categories/products-health-hearing/matrix` · `GET /api/v2/questions/results` · `GET /api/v2/questions/{slug}/results` (직전 주 비교 포함) · `GET /api/v2/entities/{id}/overview`를 서버에서 6시간 캐시(`unstable_cache`, ETag 304 재검증)와 함께 호출합니다. API 키는 서버 환경 변수에서만 읽습니다.

[라이브 서비스 열기](https://genrank-ai-split-radar.vercel.app/) · [시연 영상 (소리 포함 MP4)](https://genrank-ai-split-radar.vercel.app/demo-hearing.mp4) · [보청기 카테고리 원문](https://www.genrank.com/ko-kr/c/products-health-hearing) · [대표 질문 원문](https://www.genrank.com/ko-kr/q/health-hearing-best-general-2)

## 이번 주 실측 발견 (2026-11-29 ~ 2026-12-20 · 4주 누적 · 최신 주 2026-12-20)

GenRank.com이 수집한 보청기 질문 4종 × AI 서비스 6곳 = **실제 AI 답변 24편 원문 전수 검사** ([lib/hearing.ts](lib/hearing.ts)):

- **고주파 자음 손실(`ㅅ·ㅊ·ㅌ`) 설명: 24편 중 단 2편 (8.3%), 누락 22편 (91.7%)** — `티 안 나는 초소형 보청기 추천해 줘`(0/6편)·`가성비 좋은 충전식 보청기 뭐 있어?`(0/6편) 모두 **0편**. `GPT-6 Luna`(0/4), `Claude Haiku 5.5`(0/4), `Google AI Overviews`(0/4), `Naver AI Tab`(0/4) 모두 0편.
- **국민건강보험 급여 금액(117.9만~131만 원) 명시: 24편 중 단 5편 (20.8%), 누락 19편 (79.2%)** — `Claude Haiku 5.5`·`Naver AI Briefing`·`Naver AI Tab`은 각 **0/4편**.
- **공산품 음성증폭기 혼입: 24편 중 7편 (29.2%)** — `Naver AI Tab`은 **4/4편 전원(100%)** 쇼핑 공산품 음성증폭기를 섞었으며 피팅 언급 `0/4편`, 급여 언급 `0/4편`.
- **해외 비처방 OTC 혼입: 1편** (`Claude Haiku 5.5`, 미국 시장 기준 제품).
- **직전 주(`2026-12-13`) 대비 변화** — 대표 질문(`부모님께 해드리기 좋은 보청기 추천해 줘`)의 고주파 설명은 `2/6 → 1/6편`, 급여 금액 명시는 `2/6 → 3/6편`.

<img src="docs/hearing-home.jpg" alt="이렇게 들려요 데스크톱 첫 화면 — 실시간 청력 시뮬레이터와 청력도 SVG" width="76%"> <img src="docs/hearing-mobile.jpg" alt="390px 모바일 화면 — 가로 넘침 0px, 버튼 높이 48px 이상" width="20%">

## 핵심 기능과 바로 이어지는 행동

1. **실시간 Web Audio 청각 체험 (첫 화면 1탭)**: [HearingLab.tsx](components/HearingLab.tsx)에서 `[식당 대화 바로 듣기]`(한국어 음성 샘플 3종: 식당 대화·TV 뉴스·손주 전화) 또는 `[내 목소리 3초 말하기]`(기기 내 로컬 처리, 서버 전송 없음)를 재생한 채 **정상 귀 / 부모님 귀(고주파 난청) / AI 추천 공산품 음성증폭기 / 맞춤 피팅 보청기**를 즉시 전환하며 [청력도 SVG](components/AudiogramCanvas.tsx)(한국어 말소리 바나나)와 함께 비교합니다.
2. **질문별·브랜드별 AI 답변 원문 감사**: 4개 질문 전용 SSR 페이지(`/hearing/[slug]`)와 15개 브랜드 전용 SSR 페이지(`/aid/[slug]`)에서 실제 AI 답변 발췌, 누락 태그, 함께 거론된 브랜드, GenRank 브랜드·질문·출처 원문 링크를 제공합니다(`/sitemap.xml` **21개 URL**, 고유 제목·설명·canonical·1200×630 동적 OG 이미지).
3. **2026 국민건강보험 보청기 급여 계산기**: 청각장애 등록·기초수급/차상위·5년 내 수급 이력·만 19세 미만 양측 조건에 따라 **최대 117만 9천 원 ~ 131만 원(양측 최대 262만 원)**과 3단계 절차를 즉시 계산합니다.
4. **상담 카드 PDF · 3단계 일정 · 재방문 루프**: **1쪽 A4 이비인후과·보청기 센터 상담 카드 PDF**(`/sheets/hearing/[slug]`, [lib/hearing-pdf.ts](lib/hearing-pdf.ts)), **청력검사(+2일) · 비교 피팅(+14일) · 4주 재조정(+42일) 일정(`.ics`)**, 가족 체험 링크 복사(`?mode=&loss=&q=`), 기기 저장 점검 체크리스트와 지난 방문 측정 주 비교 배너를 제공합니다.

<img src="docs/hearing-audit.jpg" alt="GenRank AI 답변 원문 실측 화면 — 고주파 누락·급여 금액·해외 OTC 혼입 태그" width="54%"> <img src="docs/hearing-pdf.jpg" alt="실측 데이터로 생성된 1쪽 A4 이비인후과 상담 카드 PDF" width="42%">

## 디자인과 안정성 검증

- 따뜻한 임상 종이 바탕(`#f9f6f0`)·먹색(`#1c1917`)·청록(`#0f766e`)·테라코타(`#c2410c`)와 `Pretendard` 서체, `word-break: keep-all`을 적용해 흔한 AI 그라데이션·이모지·박스 격자를 배제했습니다.
- **390×844 모바일 실측**: `scrollWidth=390 / innerWidth=390`(**가로 넘침 0px**), 주요 터치 버튼 최소 높이 **`48px`** (`9개 버튼 실측`).
- **명시적 오류·빈 응답·지연 안내**: SSR 홈/질문/브랜드 페이지([app/page.tsx](app/page.tsx), [app/loading.tsx](app/loading.tsx))와 클라이언트 `실측 API 다시 확인` 바가 모두 **빈 결과(0편)·3초 지연·API 오류(`다시 시도`)** 상태를 숨기지 않고 안내합니다.
- **자동 테스트**: `tests/hearing.test.ts`(청력 필터 프로파일, 답변 원문 감사기, 건보 급여 계산기, 3단계 `.ics`, 1쪽 A4 PDF) 포함 **15개 파일 98개 테스트 통과** (`npm test`), `tsc --noEmit` 오류 0건, `next build` 통과.

<img src="docs/hearing-aid-detail.jpg" alt="Phonak 브랜드별 SSR 상세 페이지" width="76%">

## 근거 출처

- 추천 데이터: **GenRank.com API v2** (`2026-11-29 ~ 2026-12-20 · 4주 누적`, 모든 행에 측정 주·원문 링크)
- 급여 기준: 국민건강보험공단 장애인 보조기기(보청기) 급여 공개 안내(기준액 편측 131만 원, 5년 1회)
- 청력 모델: ISO 7029 노인성 고주파 난청 근사 청력도(교육·상담용 참고 필터이며 의학적 진단을 대신하지 않습니다)
- 서체·PDF: Pretendard, `pdf-lib`, `@pdf-lib/fontkit`
