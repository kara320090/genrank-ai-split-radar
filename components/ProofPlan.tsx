"use client";

import {useMemo,useState} from "react";
import {cover, rehearsal, type Case} from "@/lib/coverage";
import {proofPath, type Claim} from "@/lib/proof";
import {stress} from "@/lib/redline";
import {source} from "@/lib/mix";
import type {SplitBrandRow as Brand} from "@/types/genrank";

type Result = NonNullable<ReturnType<typeof cover>>;
export function Plan({result,cat,period}:{result:Result;cat:string;period:string}){
  const [budget,set]=useState<number|null>(null);
  const [done,tick]=useState<number[]>([]);
  const k=Math.min(budget??result.min,result.min);
  const {score,selected,proofs}=result.plan(k);
  if(!result.failed)return null;
  const less=result.plan(result.min-1).score;
  return <section className="plan">
    <div className="folio"><strong>반례 확인 순서</strong><span>최소 {result.min}곳 / 전체 {result.models}곳</span></div>
    <h3>{result.min}곳의 자료로 {result.failed}건을 모두 반박할 수 있습니다.</h3>
    {result.min>1?<p>{result.min-1}곳으로 줄이면 가장 잘 골라도 {result.failed-less}건은 근거가 부족합니다.</p>:<p>같은 서비스에서 각 문장의 근거를 확인하세요.</p>}
    {result.min>1&&<div className="budget">확인할 곳
      {Array.from({length:result.min},(_,i)=>i+1).map(n=><button key={n} aria-pressed={n===k}
        onClick={()=>{set(n);tick([])}}>{n}곳</button>)}
    </div>}
    <div aria-live="polite">
      <b>{selected.join(" · ")}</b>
      <p>반박 가능 {score}건　/　근거 부족 {result.failed-score}건</p>
    </div>
    <details open={proofs.length<=4}>
      <summary>검토 목록 · 확인함 {done.length}/{result.failed}</summary>
      <div className="checks">{proofs.map(({hit,index,witnesses,complete,claim,need})=>
        <div key={index}>
          <label><input type="checkbox" disabled={!complete} checked={done.includes(index)}
            onChange={e=>tick(e.target.checked?[...done,index]:done.filter(i=>i!==index))}/>
            {index+1}번　{hit.a.name} / {hit.b.name}　{!complete&&"근거 부족"}</label>
          <p>{witnesses.map(({x,y})=>x.name+" "+x.mentions+"/"+x.trials+" 대 "+y.mentions+"/"+y.trials).join(" · ")}
          {" "}({witnesses.length}/{need}곳)　<a target="_blank" rel="noreferrer" href={proofPath(cat,hit.a,hit.b,claim)}>전체 근거 ↗</a></p>
        </div>)}</div>
    </details>
    <small>같은 분야의 서비스 조합 {2**result.models}개를 전부 검사했습니다. ‘모든’은 동률이나 열세 한 곳, ‘과반’은 절반 이상에서 동률 또는 열세, ‘낮지 않다’는 열세 한 곳이 반례입니다. 수동 확인은 제외합니다.</small>
    <small><a href={source("c",cat)} target="_blank" rel="noreferrer">GenRank.com ↗</a>　{period}</small>
  </section>;
}
export function PressTest({rows,cat}:{rows:Brand[];cat:string}){
  const {cases,summary}=useMemo(()=>rehearsal(rows,"all"),[rows]);
  if(!summary)return null;
  const close=cases.filter(c=>c.hit.holds&&stress(c.hit,1).all===1);
  return <><div className="discovery"><b>마감 전 실험</b><span>순위가 높으면 모든 AI에서 더 자주 언급될까?　{cases.length}쌍 중 <strong>{summary.failed}쌍</strong>에서 성립하지 않습니다.</span>
    <a href="#rehearsal" onClick={()=>{const el=document.getElementById("rehearsal");if(el instanceof HTMLDetailsElement){el.open=true;el.querySelector("select")?.focus({preventScroll:true});}}}>직접 검산 ↓</a></div>
    {!!close.length&&<details className="closecalls">
     <summary>‘모든’이 맞는 {cases.length-summary.failed}쌍 중 {close.length}쌍은 언급 한 건만 정정돼도 깨질 수 있습니다.</summary>
     <p>순위가 높은 쪽의 언급만 한 건 취소한 가정입니다. 실제 측정 오류가 발견됐다는 뜻은 아닙니다.</p>
     {close.map(({hit})=>{
       const c=stress(hit,1).removed[0];
       return <p key={hit.a.id+"-"+hit.b.id}><a href={proofPath(cat,hit.a,hit.b,"all")+"#copydesk"} target="_blank" rel="noreferrer">{hit.a.name} / {hit.b.name} 실험 ↗</a>　{c.name}에서 {c.before}/{c.trials} → {c.after}/{c.trials}, 상대 {c.other}/{c.otherTrials}</p>;
     })}
    </details>}</>;
}
export function Experiment({rows,cat,period}:{rows:Brand[];cat:string;period:string}){
  const [claim,choose]=useState<Claim>("all");
  const {cases,summary,skipped}=useMemo(()=>rehearsal(rows,claim),[rows,claim]);
  if(!summary)return null;
  return <details className="rehearsal" id="rehearsal">
    <summary>분야 전체로 실험하기　·　가상 제목 {cases.length}개 중 {summary.failed}개에 반례가 있습니다</summary>
    <p>“순위가 높은 브랜드는 <select value={claim} onChange={e=>choose(e.target.value as Claim)} aria-label="가상 제목의 주장">
      <option value="all">모든 AI에서 더 자주 언급된다</option>
      <option value="most">과반의 AI에서 더 자주 언급된다</option>
      <option value="never">어느 AI에서도 언급률이 낮지 않다</option>
    </select>”</p>
    <p>순위가 매겨진 브랜드를 두 개씩 묶어 만든 가정입니다. 실제 보도자료가 아닙니다. 순위 동률 또는 측정이 빠진 {skipped}쌍은 제외했습니다. <a href={source("c",cat)} target="_blank" rel="noreferrer">GenRank.com ↗</a>　{period}</p>
    <Plan key={claim} result={summary} cat={cat} period={period}/>
  </details>;
}
export function DraftPlan({notes,cat,period}:{notes:Case[];cat:string;period:string}){
  const result=cover(notes);
  return result?<Plan result={result} cat={cat} period={period}/>:null;
}
