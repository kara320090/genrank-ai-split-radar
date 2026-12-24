"use client";
import { useEffect, useState } from "react";
import "./hearing.css";

export default function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 3000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <main className="hl-app">
      <div className="hl-top-bar" aria-hidden="true" />
      <div className="hl-shell">
        <section className="hl-notice-card" role="status">
          <div className="hl-eyebrow">출처: GenRank.com</div>
          <h1>
            {slow
              ? "응답이 늦어지고 있습니다."
              : "GenRank.com에서 보청기 AI 답변 원문을 불러오는 중입니다."}
          </h1>
          <p className="hl-lead">
            {slow
              ? "3초 이상 지연되었습니다. 잠시 기다리거나 다시 불러오기를 눌러 주세요."
              : "실측 답변의 고주파 설명·건강보험 급여·음성증폭기 혼입 여부를 계산하고 있습니다."}
          </p>
          {slow && (
            <div className="hl-cta-row" style={{ marginTop: 18 }}>
              <button
                type="button"
                className="hl-btn-primary"
                onClick={() => window.location.reload()}
              >
                다시 불러오기
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
