"use client";
import {useState} from "react";
import type {Note} from "@/lib/manuscript";
import {tippingPoint} from "@/lib/redline";
import {route} from "@/lib/mix";

// Only the prewritten example can make a challenge. Never put personal copy in a link.
export function HeadlineQuiz({hit,cat,period}:{hit:Note["hit"];cat:string;period:string}){
 const [answer,pick]=useState<number>();
 const [share,say]=useState("");
 const p=tippingPoint(hit,"either");
 if(!p||hit.won<=hit.n/2||hit.won===hit.n)return null;
 const {a,b,n,won}=hit;
 const title=a.name+", AI 과반에서 "+b.name+"보다 자주 언급";
 const question="실측 "+won+"/"+n+"곳 우세. 오집계와 누락이 섞였다면 몇 건째에 처음으로 과반이 깨질 수 있을까요?";
 async function copy(){
   const url=location.origin+route("proof",cat,a.id,b.id,"all")+"#headline";
   const card=["[가상 제목 퀴즈] "+title,period,question,"공개 데이터로 풀기 (측정 주에 따라 답이 바뀔 수 있어요)",url].join("\n");
   try{await navigator.clipboard.writeText(card);say("예문 문제와 링크를 복사했습니다. 정답은 비밀이에요.");}
   catch{say(card);}
 }
 return <section id="headline" className="quickquiz">
   <div className="folio"><b>오늘의 편집장</b><span>가상 제목 퀴즈</span></div>
   <h3>“{title}”</h3><p>{question}</p>
   <div className="stops">{[p.count-1,p.count,p.count+1].map(k=><button key={k} aria-pressed={answer===k}
     onClick={()=>pick(k)}>{k}건</button>)}</div>
   {answer!==undefined&&<p role="status"><b>{answer===p.count?"정답입니다.":answer<p.count?"아직 과반이에요.":"더 일찍 깨질 수 있어요."}</b> {p.count-1}건까지는 최소 {p.from}/{n}곳, {p.count}건이면 {p.to}/{n}곳까지 줄어듭니다. {p.witness}</p>}
   <button onClick={copy}>친구에게 낼 문제 복사</button>
   <small>공개 예문과 검산 링크만 복사합니다.</small>
   <p role="status">{share}</p>
 </section>;
}
