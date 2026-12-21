"use client";
import { useEffect, useState } from "react";
export default function Loading() {
  const [slow,setSlow] = useState(false);
  useEffect(()=>{const id=setTimeout(()=>setSlow(true),2800); return ()=>clearTimeout(id);},[]);
  return <main className="notice" role="status">
    <h2>GenRank.com 측정 자료를 읽고 있습니다.</h2>
    {slow && <p>평소보다 응답이 늦습니다. 잠시 기다리거나 <a href="/">첫 화면으로 돌아가세요.</a></p>}
  </main>;
}
