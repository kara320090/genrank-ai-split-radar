# AI 편향 레이더 (AI Split Radar)

외식 프랜차이즈 마케팅 담당자가 주간 회의 전에 자사와 경쟁사의 AI 언급률을 비교하고, 어느 서비스에서 차이가 큰지와 어떤 출처가 인용됐는지 확인하는 도구입니다.

예를 들어 외식 프랜차이즈를 고르고 **격차 큰 순**으로 정렬합니다. 브랜드 이름을 눌러 어떤 질문에서 빠졌는지 확인한 뒤 **AI 출처 해부기**에서 같은 분야의 인용 경향을 살펴봅니다. 출처와 언급률의 상관관계만으로 순위 변동 원인을 단정할 수 없습니다.

**출처: GenRank.com (Source: GenRank.com)**

---

## 1. 문제 정의 & 타겟 사용자

- **소비자**: AI 하나만 믿고 맛집·OTT·가전 렌탈 브랜드를 선택해도 괜찮을까? 모델마다 추천 결과가 크게 다를 수 있다는 사실을 직관적으로 비교할 도구가 없습니다.
- **마케터·창업자**: *"우리 브랜드는 왜 글로벌 AI에서는 잘 나오는데 네이버 AI에서는 밀릴까?"*, *"AI는 포털 블로그·커뮤니티·언론·백과 중 무엇을 보고 추천할까?"*를 확인하고 싶어 합니다.

---

## 2. 핵심 기능 4가지

1. **AI 편향 레이더** (`/` 기본 탭)
   - 카테고리 검색 및 빠른 전환
   - **AI 편향 지수(0~100)** 파생 지표 게이지 & **글로벌 AI 1위 vs 국내 포털 AI 1위** 대결 카드
   - 6개 AI 모델별 언급률 컬러 히트맵 매트릭스 (`공식 순위순` / `글로벌-국내 격차 큰 순` 정렬)
   - 상위 브랜드 주간 순위 추이 멀티 라인 차트 (SVG)
2. **브랜드 X-Ray**
   - 브랜드 검색 및 추천 브랜드 바로가기
   - 질문별 6개 AI 모델 언급/시도 성적표, 4주 평균 포함률
   - 함께 언급되는 경쟁 브랜드(`co_mentions`) 및 AI가 인용한 도메인(`sources`) 해부
   - 경쟁 브랜드 클릭 시 즉시 X-Ray 전환
3. **AI 출처 해부기**
   - 모델별 인용 출처 유형 비중(포털·커뮤니티·미디어·백과·쇼핑·공공·SNS 등) 독립 막대 차트. 각 유형을 인용한 답변 수를 해당 모델의 전체 답변 수로 나눕니다. 중복 인용이 있어 합계가 100%를 넘을 수 있습니다.
   - 최다 인용 도메인 Top 15 및 실제 인용 URL 펼침 보기
4. **AI 1위 맞히기 챌린지**
   - 선택한 카테고리의 순위·언급률·격차 데이터로 즉석 생성되는 최대 3문제 인터랙티브 퀴즈

---

## 3. 활용한 GenRank.com API v2 엔드포인트 (9종)

모든 요청은 CORS 제약 및 API 키 보호를 위해 **Next.js 서버 API 라우트**(`/api/genrank/...`)에서만 수행합니다.

| 엔드포인트 | 용도 |
| :--- | :--- |
| `GET /api/v2/models` | 활성 AI 모델 목록·가중치·이름 매핑 |
| `GET /api/v2/runs` | 최근 측정 주차(`week_start`) 및 완료 상태 확인 |
| `GET /api/v2/categories` | 전체 카테고리 목록 및 검색 |
| `GET /api/v2/categories/{key}/rankings` | 공식 브랜드 순위, 점수, 전주 대비 변동 |
| `GET /api/v2/categories/{key}/matrix` | 6개 AI 모델별 언급 수 / 시도 수 매트릭스 |
| `GET /api/v2/categories/{key}/history` | 최근 주간 순위 추이 시계열 |
| `GET /api/v2/categories/{key}/citations` | 모델별 인용 출처 유형 및 최다 인용 도메인·URL |
| `GET /api/v2/entities/search` | 브랜드 실시간 검색 |
| `GET /api/v2/entities/{id}/overview` | 브랜드 통합 프로필(질문 성적·경쟁사·출처·추이) |

---

### 분석 방법

- 상위 15개 이내의 브랜드가 비교 대상입니다. 4주간 모델별 언급 횟수를 시도 횟수로 나눠 그룹 안에서 단순 평균합니다. 글로벌 평균에서 국내 포털 평균을 뺀 값이 격차(%p)입니다. 시도가 0인 모델은 제외합니다.
- 자체 지수는 상위 5개 평균 절대 격차 × 2, 두 그룹 선두가 다를 때 22점, (서로 다른 선두 수 − 1) ÷ (모델 수 − 1) × 20, 상위 5개 중 가장 큰 모델 간 차이 × 0.25를 더해 반올림하고 100점으로 제한합니다. 공동 선두는 표의 앞 순서로 대표를 정합니다.
- 표의 공식 순위와 점수는 API 원본 기준입니다. 자체 지수는 추천 결과가 얼마나 다른지 보여주며 공정성이나 브랜드 품질을 평가하지 않습니다.

## 4. 캐싱 · ETag · 할당량 보호 설계

- **Vercel 캐시**는 정상적인 공용 응답만 저장합니다. 초기 정보는 30분, 카테고리와 브랜드 상세는 6시간입니다. 검색어를 포함한 요청과 불완전한 응답은 공유하지 않습니다.
- **서버 TTL 캐싱**: 주간 데이터 기본 6시간(`GENRANK_CACHE_TTL_SECONDS`로 조절 가능), `/runs` 30분 (서버 인스턴스 메모리 기준, 재시작 시 초기화)
- **`ETag` / `If-None-Match` (`304 Not Modified`)**: 만료 후 재검증 시 본문 재전송 없이 캐시 갱신
- **요청 병합(In-flight coalescing)**: 동일 URL 동시 요청을 1건의 업스트림 호출로 합침
- **`301 MOVED_PERMANENTLY` 자동 추적**: 병합된 엔티티 호출 시 최대 2홉 자동 리다이렉트
- **`429` / `503` / 네트워크 장애 복구**: 만료된 캐시가 있으면 `stale: true`로 안전하게 폴백
- **데모 모드 분리**: `GENRANK_API_KEY`가 비어 있을 때만 상단 경고 배너와 함께 로컬 샘플 미리보기 데이터(`mode: "demo"`)로 동작하며, 키 설정 후 서버를 재시작하거나 다시 배포하면 주간 데이터로 전환됩니다. 인증 오류가 발생해도 샘플로 바꾸지 않습니다.

---

## 5. 로컬 실행 및 Vercel 배포 가이드

### 로컬 실행
```bash
npm ci
# 선택 사항. Windows PowerShell에서는 Copy-Item .env.example .env.local
cp .env.example .env.local
# .env.local 파일에 GENRANK_API_KEY=grk_... 입력 (Git에 커밋 금지)
npm run dev
```
테스트 및 빌드 확인:
```bash
npm run typecheck
npm test
npm run build
```

### Vercel 배포
1. GitHub 공개 저장소에 푸시합니다 (`.gitignore`가 `.env.local`을 자동 제외합니다).
2. [Vercel](https://vercel.com)에서 해당 저장소를 Import 합니다.
3. **Settings → Environment Variables**에 `GENRANK_API_KEY`를 추가한 뒤 Deploy 합니다.
4. `GENRANK_API_KEY`는 [https://www.genrank.com/api-key](https://www.genrank.com/api-key)에서 Google 로그인 및 문자 인증 후 발급받을 수 있습니다.

---

## 6. 출처 및 도구 사용 내역

- **데이터 출처**: `출처: GenRank.com (Source: GenRank.com)`  
  본 서비스는 GenRank.com 원시 순위·언급률·인용 데이터를 변형 없이 표시하며, **AI 편향 지수**와 **글로벌-국내 격차(%p)**는 원시 언급률을 기반으로 산출한 **파생 지표**임을 화면에 명시합니다.
- **오픈소스 라이브러리**: Next.js 15, React 19, TypeScript, Tailwind CSS, Lucide React, Vitest
- **AI 코딩 도구 사용 범위**: Google Antigravity(Gemini)를 활용해 프로젝트 구조 설계, TypeScript 타입·API 프록시 클라이언트 구현, UI 컴포넌트 작성, 단위 테스트 및 문서 초안 작성을 수행했습니다.

- **OpenAI Codex**로 인용률 분모, 퀴즈 정답과 보기 순서, API 호출 제한 처리, 검색 상태, 데이터 표시를 점검하고 수정했습니다. 테스트와 문서 보완, 배포 준비에도 사용했습니다.
- [공식 API 문서](https://www.genrank.com/data/api) · [공모전 안내](https://www.genrank.com/ko-kr/contest)
