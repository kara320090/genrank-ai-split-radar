# 미결 사건부 · AI 언급 기록으로 푸는 교실 추리극

미디어 수업 첫 3분, 학생은 익명 기록에서 AI 단서를 골라 후보를 지웁니다. 끝까지 같은 기록이면 ‘증거 불충분’이 정답입니다. 교사는 학생용 대조표와 교사용 정답지를 각각 인쇄합니다.

**실행 방법**　Node.js 22에서 npm ci 후 .env.local에 GENRANK_API_KEY를 설정하고 npm run dev → http://localhost:3000 을 엽니다. 키가 없으면 예시 표시가 붙습니다. npm test, npm run typecheck, npm run build로 검증합니다.

**GenRank.com API v2**　GET /api/v2/categories/{key}/matrix 의 서비스별 mentions와 trials로 단서, 탈락 이유, 정답과 최단 경로를 만듭니다. GET /api/v2/models · /api/v2/runs · /api/v2/categories로 AI 이름, 주차, 분야를 읽습니다. 분야별 /rankings, /history, /citations, /api/v2/entities/search 및 /api/v2/entities/{id}/overview는 탐색기에 연결됩니다. 키는 서버에서만 사용합니다.

[이번 주 사건 열기](https://genrank-ai-split-radar.vercel.app/) · [외식 원문](https://www.genrank.com/ko-kr/c/services-restaurant-brands)

<img src="docs/desk.jpg" alt="가로로 펼친 사건지와 6개 단서, 처음 남은 후보 15곳" width="72%"> <img src="docs/mobile.jpg" alt="390픽셀에서 한 열로 배치한 사건지" width="18%">

[27초 실제 작동 영상](https://drive.google.com/file/d/1ovlMcMirNq1Q56ERa3aEISnoqFNuDMvZ/view) · [판정 화면 보기](docs/decision.jpg) · [모바일 레이아웃과 인쇄 스타일](app/case.css) · [추리와 판정](components/CaseRoom.tsx) · [최소 조합 검증](tests/cases.test.ts)

## 종이 한 장에서 시작하는 수업

아이보리 사건지에 먹색 글자, 적갈색 도장과 얇은 절취선을 썼습니다. 데스크톱에서는 좌측 사건·우측 단서, 800px 이하는 한 열로 바뀝니다. 휴대폰 단서 행은 최소 46px입니다.

## 왜 결론을 못 내는지도 정답이다

2026-11-29 ~ 2026-12-20 측정 주 외식 15개 브랜드에서 서로 다른 기록은 14개입니다. 신전떡볶이와 파파존스는 6개 AI에서 차례로 4, 4, 4, 4, 4, 1회씩 언급됐고 시도 수는 각각 32회입니다. GPT-6 Luna, Claude Haiku 5.5, Naver AI Tab만 열어도 이 둘이 남습니다. 다른 단서 3개를 전부 열어도 둘을 구별할 수 없습니다. 언급 횟수가 같다고 응답 원문이나 품질까지 같다는 뜻은 아닙니다.

같은 서비스 집합의 유효한 자료만 사용해 (언급 수, 시도 수)가 모두 같은 행을 하나의 사건으로 묶습니다. 단서 부분집합을 크기 순으로 모두 검사해 전체 단서를 쓴 것과 같은 후보만 남기는 최소 조합을 찾습니다. 선택한 단서로 근거가 충분할 때만 해결로 기록합니다. 기기에는 측정 주별 해결 번호만 남습니다.

## 예외 처리와 데이터 출처

3초 이상 지연 시 기다리기와 재시도, 빈 결과나 공통 서비스 부족 시 원문과 재조회, API 오류 시 복구 버튼을 표시합니다. 임시 저장 자료를 쓰면 표시합니다. 단서 옆의 카테고리 원문과 제외 사유 옆의 브랜드별 GenRank.com 원문에서 다시 확인할 수 있습니다.

[기존 교정실과 API 전체 경로 및 설치 상세](docs/EDITOR.md)
