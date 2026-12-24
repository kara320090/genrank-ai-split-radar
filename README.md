# 미결 사건부 · AI 언급 기록으로 푸는 교실 추리극

미디어 수업 첫 3분, 학생은 익명 기록에서 AI 단서를 골라 후보를 지웁니다. 끝까지 같은 기록이면 ‘증거 불충분’이 정답입니다. 교사는 학생용 대조표와 교사용 정답지를 각각 인쇄합니다.

**실행 방법**　Node.js 22에서 npm ci 후 .env.local에 GENRANK_API_KEY를 설정하고 npm run dev → http://localhost:3000 을 엽니다. 키가 없으면 예시 표시가 붙습니다. npm test, npm run typecheck, npm run build로 검증합니다.

**GenRank.com API v2**　GET /api/v2/categories/{key}/matrix 의 서비스별 mentions와 trials로 단서, 탈락 이유, 정답과 최단 경로를 만듭니다. GET /api/v2/models · /api/v2/runs · /api/v2/categories로 AI 이름, 주차, 분야를 읽습니다. 분야별 /rankings, /history, /citations, /api/v2/entities/search 및 /api/v2/entities/{id}/overview는 탐색기에 연결됩니다. 키는 서버에서만 사용합니다.

[이번 주 사건 열기](https://genrank-ai-split-radar.vercel.app/) · [외식 원문](https://www.genrank.com/ko-kr/c/services-restaurant-brands)

<img src="docs/desk.jpg" alt="가로로 펼친 사건지와 6개 단서, 처음 남은 후보 15곳" width="72%"> <img src="docs/mobile.jpg" alt="390픽셀에서 한 열로 배치한 사건지" width="18%">

[27초 실제 작동 영상](https://drive.google.com/file/d/1ovlMcMirNq1Q56ERa3aEISnoqFNuDMvZ/view) · [판정 화면 보기](docs/decision.jpg) · [모바일 레이아웃과 인쇄 스타일](app/case.css) · [추리와 판정](components/CaseRoom.tsx) · [최소 조합 검증](tests/cases.test.ts)

## 같은 21회, 서로 다른 질문

첫 사건을 해결하면 언급 비율이 가장 높은 질문도 같은지 예측합니다. 같은 기간, 같은 AI의 질문별 시도 수와 언급 수를 다시 합산하고 비율이 가장 높은 질문을 브랜드마다 찾습니다. 명단이 같아도 무엇을 물었는지까지 같은지는 별개의 문제입니다.

2026-11-29~12-20 측정 주 기준 외식 분야 6개 AI 각각의 시도를 합치면 신전떡볶이와 파파존스는 각각 21/192입니다. [떡볶이 추천 질문](https://www.genrank.com/ko-kr/q/restaurant-brands-best-general-4)의 신전떡볶이와 [피자 추천 질문](https://www.genrank.com/ko-kr/q/restaurant-brands-best-general-2)의 파파존스는 각각 21/24입니다. 두 질문을 동일 표본으로 간주하지 않습니다. 제공되지 않은 질문을 0으로 간주하지도 않습니다.

개별 사건 주소 형식 `/case/측정주/사건번호` · [질문 검산과 오류 화면](components/Reveal.tsx) · [분모 검증](tests/reveal.test.ts)

<img src="docs/evidence-report.jpg" alt="첫 HTML에 서버 렌더링된 이번 주 실측 반전 보고서 — 신전떡볶이·파파존스 21/192 vs 서로 다른 최다 언급 질문 21/24" width="84%">

교사는 근거와 원문을 공유하거나 현재 결과를 담은 다음 주 자동 비교 링크(`/replay/[분야]#기록`)와 수업 일정(.ics)을 내려받을 수 있습니다. 기기에서 직접 일정을 가져와야 등록되며, 다음 측정 주에 재방문하면 상단 복귀 배너나 일정 링크에서 이전 분수·비율과 최신 기록을 나란히 자동 비교합니다([재검증 로직](lib/revisit.ts) · [비교 화면](components/Revisit.tsx)). 질문 자료가 비었거나 3초 넘게 지연되거나 조회에 실패해도 원래 판정은 남고 재시도할 수 있습니다.

<img src="docs/revisit-compare.jpg" alt="다음 측정 주 자동 재검증 비교 화면 — 이전 주 대비 +12.5%p 증감과 질문 유지·변경 확인" width="80%">

## 두 모둠이 각각 다섯 후보를 찾았다. 겹치는 이름은?

교사용 화면 `/classroom/services-restaurant-brands` · [모둠을 나누는 알고리즘](lib/lesson.ts) · [수업 진행과 활동지](components/Classroom.tsx) · [모둠 코드 자동 대조](components/AnswerBoard.tsx) · [코드 생성·검산](lib/answers.ts)

<img src="docs/teacher-compare.jpg" alt="교사용 A/B 대조 코드 실시간 자동 비교 — 공통 후보 2개(신전떡볶이·파파존스)와 원문 링크" width="72%"> <img src="docs/mobile-sticky.jpg" alt="390픽셀 휴대폰 A 모둠 — 상단 고정 익명 기록 헤더와 하단 대조 코드" width="22%">

<img src="docs/pdf-sheets.jpg" alt="실측 데이터로 즉시 생성한 3쪽 A4 PDF — A 모둠, B 모둠, 교사용 해설" width="88%">

외식 사건 01에서 A는 GPT-6 Luna와 Claude Haiku 5.5로 이름 다섯 개를 찾습니다. B는 Naver AI Tab만 보고 다른 다섯 개를 찾습니다. 두 명단을 대조하면 신전떡볶이와 파파존스가 남습니다. 답변 원문을 보지 않고 두 브랜드를 구분할 수 있을까요?

1. 교사가 두 링크를 나눠 주거나 **3쪽 A4 PDF 활동지·해설**(`/sheets/[분야]/[측정주]/[사건번호]`, [PDF 생성기](lib/sheets.ts))을 내려받아 인쇄합니다.
2. 모둠은 휴대폰 상단에 고정되는 **익명 기록 헤더**를 보며 자기 기록과 맞는 이름을 체크하고, 하단에 생성된 **대조 코드**(`A-…`, `B-…`)를 교사에게 알립니다. 서버로 학생 정보를 전송하지 않고 사건·주차·모둠과 체크섬으로 오타만 걸러냅니다.
3. 교사 화면에 두 코드를 입력하면 **공통 후보 · A만 선택 · B만 선택 · 빠진 후보 · 잘못 고른 반례(`≠ 익명`)**가 즉시 자동 대조됩니다. 판정을 열면 공통 후보에 밑줄이 그어지고 나머지는 지워지며 원문 링크로 바로 이어집니다.

2026-12-20 측정 주 기준 최소 두 단서가 필요한 사건은 외식 7건, 야생 동물 8건, 스낵 및 과자 8건, 사무 및 학용품 4건입니다. 최소 단서 집합을 둘로 나누는 모든 방법을 검사해 양쪽 후보 수 차이가 가장 작은 조합을 고릅니다. 두 명단 모두 최종 후보 외의 이름을 포함해야 합니다. 한 모둠만으로 풀리는 사건은 제외합니다. 새 주차에 지난주 링크를 열면 최신 링크를 받도록 안내합니다.

## 종이 한 장에서 시작하는 수업

아이보리 사건지에 먹색 글자, 적갈색 도장과 얇은 절취선을 썼습니다. 데스크톱에서는 좌측 사건·우측 단서, 800px 이하는 한 열로 바뀝니다. 휴대폰 단서 행은 최소 46px이며, 후보를 고르며 스크롤할 때도 상단에 **남은 후보 수와 이미 연 단서 수치**가 고정됩니다. 교실 활동지 화면에서는 스크롤해도 모둠별 강조 색의 **익명 기록** 표 헤더가 상단에 고정되고 체크·코드 복사 바가 하단에 고정됩니다.

## 검색 노출과 개별 SSR 주소

사건(`/case/[측정주]/[사건번호]`), 두 모둠 수업(`/classroom/[분야]`), 분야(`/category/[분야]`), 브랜드(`/brand/[id]`), 질문(`/question/[id]/[slug]`)마다 개별 SSR 주소와 고유 제목·설명·canonical·1200×630 동적 OG 이미지를 제공합니다. `/sitemap.xml`에 공개 경로를 자동 등록하며, 개인/인쇄용 경로(`/api/`, `/replay/`, `/sheets/`)만 `robots.txt`와 `noindex`로 색인에서 제외합니다.

## 왜 결론을 못 내는지도 정답이다

2026-11-29 ~ 2026-12-20 측정 주 외식 15개 브랜드에서 서로 다른 기록은 14개입니다. 신전떡볶이와 파파존스는 6개 AI에서 차례로 4, 4, 4, 4, 4, 1회씩 언급됐고 시도 수는 각각 32회입니다. GPT-6 Luna, Claude Haiku 5.5, Naver AI Tab만 열어도 이 둘이 남습니다. 다른 단서 3개를 전부 열어도 둘을 구별할 수 없습니다. 언급 횟수가 같다고 응답 원문이나 품질까지 같다는 뜻은 아닙니다.

같은 서비스 집합의 유효한 자료만 사용해 (언급 수, 시도 수)가 모두 같은 행을 하나의 사건으로 묶습니다. 단서 부분집합을 크기 순으로 모두 검사해 전체 단서를 쓴 것과 같은 후보만 남기는 최소 조합을 찾습니다. 선택한 단서로 근거가 충분할 때만 해결로 기록합니다. 기기에는 측정 주별 해결 번호만 남습니다.

## 예외 처리와 데이터 출처

프로덕션 API 클라이언트([lib/genrank-client.ts](lib/genrank-client.ts))는 하드코딩된 예시 데이터로 폴백하지 않습니다. `GENRANK_API_KEY` 누락 또는 장애 시 오류를 숨기지 않고 그대로 알립니다. 메인 사건부([CaseRoom.tsx](components/CaseRoom.tsx)) 안에 **실측 API 동기화** 버튼을 두어 3초 이상 지연·빈 결과·API 오류(503 등) 발생 시 기존 화면을 유지한 채 `다시 시도` 복구 UI를 표시합니다. 모든 단서와 반전 근거 옆에 측정 주·분야 원문·브랜드별·질문별 `GenRank.com` 원문 링크를 배치했습니다.

<img src="docs/error-recovery.jpg" alt="API 오류 안내와 다시 시도 복구 화면" width="76%">

[기존 교정실과 API 전체 경로 및 설치 상세](docs/EDITOR.md)
