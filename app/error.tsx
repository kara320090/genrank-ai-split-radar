"use client";
export default function ErrorPage() {
  return <main className="notice" role="alert"><h2>GenRank.com API 오류로 측정 자료를 불러오지 못했습니다.</h2>
    <p>연결 상태나 API 조회 한도를 확인한 뒤 잠시 후 다시 시도하세요.</p>
    <button onClick={()=>location.reload()}>다시 시도</button>　<a href="/">첫 화면</a></main>;
}
