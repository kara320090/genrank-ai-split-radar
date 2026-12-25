export default function NotFound() {
  return (
    <main className="hl-app">
      <div className="hl-top-bar" aria-hidden="true" />
      <div className="hl-shell">
        <section className="hl-notice-card">
          <div className="hl-eyebrow">404 · 페이지를 찾을 수 없음</div>
          <h1>요청하신 질문 또는 브랜드 페이지가 없습니다.</h1>
          <p className="hl-lead">
            첫 화면에서 10초 청각 체험과 이번 주 GenRank 보청기 실측 결과를 확인해 주세요.
          </p>
          <div className="hl-cta-row" style={{ marginTop: 20 }}>
            <a className="hl-btn-primary" href="/">
              첫 화면으로 돌아가기
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
