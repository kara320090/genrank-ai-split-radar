"use client";
import {useState} from "react";
import type {SplitBrandRow as Brand} from "@/types/genrank";
import {review} from "@/lib/manuscript";
import {source,route} from "@/lib/mix";
export function CopyDesk({rows,period,cat,example}:{rows:Brand[];period:string;cat:string;example:string}){
 const [text,edit]=useState("");
 const [revised,revise]=useState(false);
 const [status,report]=useState("");
 const {output,notes}=review(text,rows,period);
 function set(next:string){edit(next);revise(false);report("");}
 function exportText(){
   const content=[output,"","검산 근거",period,"출처: GenRank.com "+source("c",cat),
     ...notes.flatMap((n,i)=>[(i+1)+". "+n.original,n.reason,location.origin+route("proof",cat,...n.ids,n.claim)])].join("\r\n");
   const a=document.createElement("a");a.download="press-proof.txt";
   a.href=URL.createObjectURL(new Blob(["\uFEFF"+content],{type:"text/plain;charset=utf-8"}));a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),3000);report("교정본 뒤에 문장별 검산표 주소를 붙였습니다.");
 }
 return <section className="copydesk" id="copydesk">
   <h3>내 원고에 적용하기</h3>
   <p>초안에서 두 브랜드가 들어간 비교문을 찾습니다. 원고는 이 탭 안에서만 처리합니다.</p>
   <div className="deskgrid">
    <div><label htmlFor="manuscript">원고 원문 · {text.length}/5000</label>
     <textarea id="manuscript" rows={6} value={text} maxLength={5000} onChange={e=>set(e.target.value)}
      placeholder={example}/>
     <button onClick={()=>set(text?"":"주간 회의 메모\n"+example+"\n"+example.replace("모든 AI","과반의 AI")+"\n문안 확인 후 공유합니다.")}>{text?"원고 비우기":"예문으로 체험"}</button>
    </div>
    <div aria-live="polite">
     <b>검산 가능 {notes.length}문장　·　수정 필요 {notes.filter(n=>!n.holds).length}건</b>
     {!notes.length?<p>{text?"지원하는 비교문을 찾지 못해 원문을 유지합니다. ":""}지원 문형은 ‘A, 모든 AI에서 B보다 더 자주 언급됐다.’입니다. ‘과반의’도 가능합니다. 측정 목록에 없는 브랜드와 다른 문장은 판정하지 않습니다.</p>:
      revised?<><p className="fixed">{output}</p><button onClick={exportText}>전체 교정본과 근거 받기 ↓</button>　<button onClick={()=>{revise(false);report("")}}>적용 취소</button></>:
       <>{notes.map((n,i)=><div key={i} className="checkline">
         <b>{i+1}. {n.holds?"표본 내 성립":"수정 필요"}</b> {n.original}
         <p>{n.reason} <a href={route("proof",cat,...n.ids,n.claim)} target="_blank" rel="noreferrer">문장 검산표 ↗</a></p>
         <p>→ {n.result}</p></div>)}
         <button onClick={()=>revise(true)}>원문에서 검산한 {notes.length}문장만 바꾸기</button></>}
     <p>{status}</p>
    </div>
   </div>
 </section>;
}
