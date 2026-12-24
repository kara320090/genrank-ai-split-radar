"use client";
import {useEffect,useState} from "react";
import {compareWeek,unpack,type Snapshot} from "@/lib/revisit";
import {makeCases,type Suspect} from "@/lib/cases";
import type {WindowDates} from "@/lib/reveal";
import {source,route} from "@/lib/mix";
import {periodLabel} from "@/lib/proof";
type Result={row?:Suspect;value:ReturnType<typeof compareWeek>;error?:boolean};
export function Revisit({cat,dates,demo,rows}:{cat:string;dates:WindowDates;demo:boolean;rows:Suspect[]}){
 const [archive,load]=useState<Snapshot|null>(null),[data,set]=useState<Result[]>([]);
 const [msg,say]=useState("저장한 질문을 찾고 있습니다."),[retry,attempt]=useState(0);
 useEffect(()=>{
  const refresh=()=>attempt(i=>i+1);
  window.addEventListener("hashchange",refresh);
  const ctrl=new AbortController();
  let active=true;
  const slow=setTimeout(()=>{if(active)say("3초가 지나 응답이 늦어지고 있습니다. 잠시 기다리거나 다시 대조하세요.")},3000);
  const timer=setTimeout(()=>ctrl.abort(),14000);
  const old=unpack(location.hash.slice(1),demo);
  load(old);set([]);
  if(!old){clearTimeout(slow);clearTimeout(timer);say("이 기기의 일정이나 결과 카드에서 재검증 링크를 다시 열어 주세요.");}
  else{
   say("같은 질문과 같은 AI의 이번 주 기록을 대조합니다.");
   Promise.all(old.items.map(async (item,i):Promise<Result>=>{
    const row=rows.find(r=>r.id===item.id);
    if(!row)return {value:null};
    try{
     const res=await fetch(route("api","genrank","entities",row.id),{signal:ctrl.signal});
     if(!res.ok)throw Error();
     const env=await res.json();
     if(env.stale||env.mode!==(demo?"demo":"live"))throw Error();
     return {row,value:compareWeek(old,i,row,env.data,dates)};
    }catch{return {row,value:null,error:true}}
   })).then(result=>{
    if(!active)return;
    set(result);
    say(old.to===dates.to_week?"아직 같은 측정 주입니다. 다음 측정이 나오면 이 링크에서 자동으로 비교합니다.":
     old.to>dates.to_week?"저장 기록이 더 최신입니다. 잠시 뒤 다시 확인하세요.":"새 측정 주가 열렸습니다. 같은 질문의 언급률 변화를 확인하세요.");
   }).finally(()=>{clearTimeout(slow);clearTimeout(timer)});
  }
  return()=>{active=false;ctrl.abort();clearTimeout(slow);clearTimeout(timer);window.removeEventListener("hashchange",refresh)};
 },[dates,demo,rows,retry]);
 const pair=data.length===2&&data.every(d=>d.value);
 const previous=archive&&archive.items.length===2&&archive.items[0].slug===archive.items[1].slug;
 const current=pair&&data[0].value!.top.slug===data[1].value!.top.slug;
 const index=makeCases(rows).findIndex(c=>c.truth.some(t=>t.id===archive?.items[0].id));
 const pct=(m:number,n:number)=>m+"/"+n+" ("+(100*m/n).toFixed(1)+"%)";
 return <main className="room"><div className="casewrap revisit">
  <header className="mast"><strong><i aria-hidden="true"/>미결 사건부</strong><a href="/">사건 목록</a></header>
  <div className="serial">{demo?"연습용 · 예시 자료":"주간 재검증"}　/　{periodLabel(dates)}</div>
  <h1>같은 질문, 달라진 답?</h1><p role="status">{msg}</p>
  {archive&&<>
   <p className="byline">저장한 주 {archive.from} ~ {archive.to} → 현재 주 {dates.from_week} ~ {dates.to_week} · AI {archive.models.length}곳</p>
   {pair&&<h2>최고 언급률 질문　{previous?"같음":"다름"} → {current?"같음":"다름"}</h2>}
   {data.map(({row,value,error},i)=>{
    const old=archive.items[i],q=value?.current;
    const labelText=q?.text||old.text,slug=q?.slug||old.slug;
    return <article key={old.id}>
     <h3>{row?.name||old.name}</h3>
     <p>{demo?labelText:<a href={source("q",slug)} target="_blank" rel="noreferrer">{labelText} ↗</a>}</p>
     <div className="pair"><span>저장한 주 <b>{pct(old.m,old.n)}</b></span>
      <span>이번 주 <b>{q?pct(q.mentions,q.trials):"비교 보류"}</b></span></div>
     {!value?<p>{error?"조회에 실패했습니다. 다시 대조해 주세요.":"현재 자료에 같은 후보·기간 길이·AI 조합이 없습니다."}</p>:
      <><p>{value.delta===null?"기존 질문 기록이 없어 증감을 계산하지 않습니다.":Math.abs(value.delta)<0.00001?"같은 질문의 언급률이 유지됐습니다.":(value.delta>0?"+":"")+value.delta.toFixed(1)+"%p · 같은 질문의 언급률 변화"}</p>
       <p>{value.changed?"최고 언급률 질문 변경":"최고 언급률 질문 유지"}　<a href={route("question",old.id,value.top.slug)}>{value.top.text} · {pct(value.top.mentions,value.top.trials)} →</a></p></>}
    </article>;
   })}
   <p className="footnote">저장값은 링크에 담긴 참고 자료입니다. 주간 누적 기간은 일부 겹칠 수 있습니다.</p>
   <div className="choices"><button onClick={()=>attempt(retry+1)}>다시 대조</button>
    <a className="next" href={cat==="services-restaurant-brands"&&index>=0?route("case",dates.to_week,index+1):route("classroom",cat)}>이번 주 사건 다시 풀기 →</a></div>
  </>}
  <footer><a href={source("c",cat)} target="_blank" rel="noreferrer">GenRank.com 분야 원문 ↗</a></footer>
 </div></main>;
}
