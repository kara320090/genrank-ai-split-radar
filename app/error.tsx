"use client";

export default function ErrorPage() {
  return (
    <main className="hl-app">
      <div className="hl-top-bar" aria-hidden="true" />
      <div className="hl-shell">
        <section className="hl-notice-card" role="alert">
          <div className="hl-eyebrow">GenRank.com API 오류</div>
          <h1>보청기 실측 데이터를 불러오지 못했습니다.</h1>
          <p className="hl-lead">
            예시 데이터로 대체하지 않고 오류를 그대로 안내합니다. 연결 상태나 API 조회 한도를
            확인한 뒤 잠시 후 다시 시도해 주세요.
          </p>
          <div className="hl-cta-row" style={{ marginTop: 20 }}>
            <button
              type="button"
              className="hl-btn-primary"
              onClick={() => window.location.reload()}
            >
              다시 시도
            </button>
            <a className="hl-btn-secondary" href="/">
              첫 화면으로
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
