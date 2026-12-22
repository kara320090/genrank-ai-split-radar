"use client";
import {useState,useEffect} from "react";
export default function Loading(){
 const [slow,set]=useState(false);
 useEffect(()=>{const timer=setTimeout(()=>set(true),3000);return()=>clearTimeout(timer)},[]);
 return <main className="notice" role="status">{slow?"응답이 늦어지고 있습니다. 연결을 확인하거나 잠시 기다려 주세요.":"GenRank.com에서 측정 기록을 불러옵니다."}
 {slow&&<button onClick={()=>location.reload()}>다시 불러오기</button>}</main>;
}
