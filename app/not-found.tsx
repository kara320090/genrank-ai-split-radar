import Link from "next/link";

export default function NotFound() {
  return (
    <main className="dl-shell">
      <div className="dl-card">
        <h1 className="dl-section-title">찾는 책상 기록이 없습니다</h1>
        <p className="dl-note" style={{ marginBottom: 14 }}>
          주소가 바뀌었거나 현재 측정 주에 포함되지 않은 조명·질문입니다.
        </p>
        <Link href="/" className="dl-btn dl-btn-primary">
          책상 불빛 첫 화면으로
        </Link>
      </div>
    </main>
  );
}
