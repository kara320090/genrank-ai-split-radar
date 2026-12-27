"use client";

import { useEffect, useState } from "react";

export default function Loading() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setSlow(true), 3000);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <main className="dl-shell">
      <div className="dl-card" role="status" aria-live="polite">
        <p className="dl-section-title" style={{ marginBottom: 6 }}>
          책상 불빛 데이터를 불러오는 중입니다…
        </p>
        <p className="dl-note">
          {slow
            ? "응답이 3초를 넘고 있습니다. GenRank.com 실측 API가 느린 상태이니 잠시만 더 기다려 주세요."
            : "GenRank.com 조명 순위와 공부용 스탠드 질문 응답을 읽고 있습니다."}
        </p>
      </div>
    </main>
  );
}
