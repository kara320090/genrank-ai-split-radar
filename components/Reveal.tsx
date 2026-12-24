"use client";
import {useEffect,useState} from "react";
import {source,route} from "@/lib/mix";
import {meeting} from "@/lib/meeting";
import type {Suspect} from "@/lib/cases";
import {strongestQuestion,type WindowDates} from "@/lib/reveal";
import {pack,snapshot} from "@/lib/revisit";
import {periodLabel} from "@/lib/proof";

type Evidence={row:Suspect;q:NonNullable<ReturnType<typeof strongestQuestion>>};
type Props={cat:string;truth:Suspect[];dates:WindowDates;demo:boolean};
export function Reveal({cat,truth,dates,demo}:Props){
 const [attempt,run]=useState(0),[status,tell]=useState(""),[data,record]=useState<Evidence[]>([]);
 const [choice,vote]=useState(""),[info,say]=useState("");
 useEffect(()=>{
  if(!attempt)return;
  const ctrl=new AbortController();
  let stopped=false;
  tell("질문별 원자료를 불러옵니다.");
  const slow=setTimeout(()=>tell("3초가 지나 응답이 늦어지고 있습니다. 잠시 기다리거나 다시 시도하세요."),3000);
  const limit=setTimeout(()=>ctrl.abort(),14000);
  Promise.all(truth.slice(0,2).map(async row=>{
   const res=await fetch(route("api","genrank","entities",row.id),{signal:ctrl.signal});
   if(!res.ok)throw Error();
   const env=await res.json();
   if(env.stale||env.mode!==(demo?"demo":"live"))throw Error();
   const q=strongestQuestion(row,env.data,dates);
   return q?{row,q}:null;
  })).then(items=>{
   if(stopped)return;
   if(items.some(i=>!i)){tell("같은 기간과 AI를 모두 갖춘 질문이 없습니다. 다른 사건을 열어 보세요.");return}
   const resolved=items as Evidence[];
   record(resolved);tell("");
   try{
    const token=pack(snapshot(resolved,dates,demo));
    localStorage.setItem("revisit-"+cat+"-"+demo,JSON.stringify({week:dates.to_week,period:periodLabel(dates),token,names:resolved.map(d=>d.row.name)}));
   }catch{}
  }).catch(()=>{if(!stopped)tell("질문 API 응답을 받지 못했습니다. 기존 판정은 유지됩니다.")})
   .finally(()=>{clearTimeout(slow);clearTimeout(limit)});
  return()=>{stopped=true;ctrl.abort();clearTimeout(slow);clearTimeout(limit)};
 },[attempt,cat,dates,truth,demo]);
 const a=truth[0],total=a.cells.reduce((n,c)=>n+c.mentions,0),all=a.cells.reduce((n,c)=>n+c.trials,0);
 const pair=truth.length>1;
 const same=pair&&data.length===2&&data[0].q.slug===data[1].q.slug;
 const prompt=pair?"언급률이 가장 높은 질문도 같을까요?":"이 이름이 가장 자주 나온 질문을 찾아볼까요?";
 const summary=(demo?"예시 자료 · 실제 측정 아님\n":"")+data.map(({row,q})=>row.name+" · "+q.text+" → "+q.mentions+"/"+q.trials+(demo?"":" "+source("q",q.slug))).join("\n");
 const revisitPath=data.length?route("replay",cat)+"#"+pack(snapshot(data,dates,demo)):"";
 function calendar(){
  const url=location.origin+revisitPath;
  const blob=new Blob([meeting("미결 사건부 · 새 측정 주 다시 풀기",periodLabel(dates)+"\n"+summary+"\n지난 기록과 대조하세요.",url)],{type:"text/calendar;charset=utf-8"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="casebook.ics";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  say("7일 뒤 자동 비교 링크를 담은 일정(casebook.ics)을 저장했습니다.");
 }
 async function share(){
  const text="미결 사건부 · "+periodLabel(dates)+"\n분야 전체 "+total+"/"+all+"\n"+summary+"\n집계 범위가 다르면 의미도 달라집니다.\n"+location.href;
  try{if(navigator.share)await navigator.share({title:"미결 사건부",text});else{await navigator.clipboard.writeText(text);say("근거와 원문 주소를 복사했습니다.")}}
  catch(e){if(!(e instanceof Error&&e.name==="AbortError"))say(text)}
 }
 return <section className="follow">
  <div className="serial">추가 수사 · 분야 전체 {total} / {all}</div>
  <h3>{prompt}</h3>
  {truth.length>2&&<p>남은 후보 중 앞의 두 이름을 대조합니다.</p>}
  {!attempt&&<div className="choices">{(pair?["같다","다르다"]:["질문 단서 열기"]).map(v=>
    <button key={v} onClick={()=>{vote(v);run(1)}}>{v} →</button>)}</div>}
  <p role="status">{status}</p>
  {status&&status!=="질문별 원자료를 불러옵니다."&&<button className="plain" onClick={()=>run(attempt+1)}>다시 시도</button>}
  {!!data.length&&<>
   {pair&&<strong>{choice===(same?"같다":"다르다")?"예측 적중! ":"다시 살펴보세요. "}{same?"같은 질문입니다.":"서로 다른 질문입니다."}</strong>}
   {data.map(({row,q})=><article key={row.id}>
    <b>{demo?"예시 · "+row.name:<a href={source("e",row.slug)} target="_blank" rel="noreferrer">{row.name} ↗</a>} {q.mentions} / {q.trials}</b>
    <p>{demo?q.text:<a href={source("q",q.slug)} target="_blank" rel="noreferrer">{q.text} ↗</a>}</p>
    <a href={route("question",row.id,q.slug)}>AI별 질문 기록 보기 →</a>
   </article>)}
   <p>{periodLabel(dates)} · 같은 AI {a.cells.length}곳에서 기록이 완전한 질문 중 언급 비율이 가장 높은 한 건씩입니다. 동률이면 시도 수가 많은 순, 이후 응답 순입니다. 질문별 자료와 분야 전체의 분모는 다를 수 있습니다. {pair&&"이 발견으로도 익명 기록의 주인을 단정할 수 없습니다."}</p>
   <div className="choices"><a className="revisit-link" href={revisitPath}>다음 주 자동 비교 열기 →</a>{!demo&&<button onClick={share}>근거와 원문 공유</button>}<button onClick={calendar}>7일 뒤 재검증 일정 저장</button></div>
   <p role="status">{info}</p>
  </>}
 </section>;
}
