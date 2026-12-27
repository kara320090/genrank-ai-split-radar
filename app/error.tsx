"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="dl-shell">
      <div className="dl-card" role="alert">
        <h1 className="dl-section-title">화면을 열지 못했습니다</h1>
        <p className="dl-note" style={{ marginBottom: 14 }}>
          잠시 연결이 흔들렸거나 GenRank API 응답이 지연됐습니다. 다시 시도해 주세요.
        </p>
        <div className="dl-actions-primary">
          <button type="button" className="dl-btn dl-btn-primary" onClick={() => reset()}>
            다시 시도
          </button>
          <Link href="/" className="dl-btn">
            첫 화면으로 돌아가기
          </Link>
        </div>
      </div>
    </main>
  );
}
