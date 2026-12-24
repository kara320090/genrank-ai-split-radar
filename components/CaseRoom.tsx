"use client";
import {useEffect,useMemo,useState} from "react";
import {makeCases,verdict,type Suspect} from "@/lib/cases";
import {Reveal} from "./Reveal";
import {topics} from "@/lib/lesson";
import {source,route} from "@/lib/mix";
import {meeting} from "@/lib/meeting";
import {periodLabel} from "@/lib/proof";
import {pack,snapshot,unpack} from "@/lib/revisit";
import type {SpotlightEvidence} from "@/lib/pages";

type SavedRevisit={week:string;period:string;token:string;names:string[]};
type SyncState="idle"|"loading"|"slow"|"empty"|"error"|"ok";
type Props={initial?:number;dates:{from_week:string;to_week:string};rows:Suspect[];cat:string;label:string;period:string;week:string;demo:boolean;stale:boolean;spotlight?:SpotlightEvidence[]};
const num=(i:number)=>String(i+1).padStart(2,"0");
const brand=(b:Suspect)=><a key={b.id} href={source("e",b.slug)} target="_blank" rel="noreferrer">{b.name} ↗</a>;
export function CaseRoom({initial=0,dates,rows,cat,label,period,week,demo,stale,spotlight=[]}:Props){
 const cases=useMemo(()=>makeCases(rows),[rows]);
 const [index,change]=useState(initial),[opened,open]=useState<number[]>([]),[pick,vote]=useState("");
 const [msg,say]=useState(""),[done,save]=useState<number[]>([]),[savedRevisit,setSavedRevisit]=useState<SavedRevisit|null>(null);
 const [syncState,setSyncState]=useState<SyncState>("idle"),[syncMsg,setSyncMsg]=useState("");
 const key="cases-"+cat+week+demo;
 useEffect(()=>{
   try{
     const old=JSON.parse(localStorage.getItem(key)||"[]");
     if(Array.isArray(old))save(old.filter(i=>Number.isInteger(i)&&i>=0&&i<cases.length));
   }catch{}
   try{
     const raw=JSON.parse(localStorage.getItem("revisit-"+cat+"-"+demo)||"null");
     if(raw&&typeof raw.token==="string"&&typeof raw.week==="string"&&Array.isArray(raw.names)&&unpack(raw.token,demo)){
       setSavedRevisit(raw as SavedRevisit);
     }
   }catch{}
   const params=new URLSearchParams(location.hash.slice(1));
   const id=Number(params.get("case"));
   if(params.get("week")&&params.get("week")!==week)say("측정 주가 바뀌어 이번 주 첫 사건을 열었습니다.");
   else if(Number.isInteger(id)&&id>=1&&id<=cases.length)change(id-1);
 },[key,cat,demo,cases,week]);
 const item=cases[index],catLink=<a href={source("c",cat)} target="_blank" rel="noreferrer">출처: GenRank.com · {label} ↗</a>;
 if(!item||!period)return <main className="notice" role="alert"><h1>추리할 측정 결과가 부족합니다.</h1>
 <p>{!period?"GenRank.com API에서 측정 기간을 받지 못했습니다. ":""}시도 수가 없거나 누락된 기록은 0으로 간주하지 않습니다.</p>{catLink}　<button onClick={()=>location.reload()}>다시 조회</button></main>;
 const {target,truth,best,pool,match}=item;
 const left=match(opened),{complete,right,solved}=verdict(item,opened,pick);
 const path=(i:number)=>route("case",week,i+1);
 function start(i:number){
   if(i!==index){location.assign(path(i));return}open([]);vote("");say("");window.scrollTo(0,0);
 }
 function choose(id:string){
   vote(id);
   if(verdict(item,opened,id).solved&&!done.includes(index)){
     const next=[...done,index];save(next);
     try{localStorage.setItem(key,JSON.stringify(next));}catch{say("기록 저장이 꺼져 있습니다. 이번 화면에서만 진행됩니다.");}
   }
 }
 async function share(){
   const text="미결 사건부 "+num(index)+" · "+period+"\n몇 개의 단서로 결론을 낼 수 있을까?\n"+location.origin+path(index);
   try{await navigator.clipboard.writeText(text);say("정답을 뺀 문제 링크를 복사했습니다.");}catch{say(text);}
 }
 async function refreshLive(){
   const ctrl=new AbortController();
   setSyncState("loading");
   setSyncMsg("GenRank.com API에서 최신 측정 자료를 확인하고 있습니다.");
   const slowTimer=setTimeout(()=>{
     setSyncState("slow");
     setSyncMsg("3초가 지나 응답이 늦어지고 있습니다. 잠시 기다리거나 다시 시도하세요.");
   },3000);
   const abortTimer=setTimeout(()=>ctrl.abort(),14000);
   try{
     const res=await fetch(route("api","genrank","category",cat),{signal:ctrl.signal,cache:"no-store"});
     if(!res.ok)throw Error("API "+res.status);
     const env=await res.json();
     const liveRows=env?.data?.splitAnalysis?.rows;
     const liveWin=env?.data?.matrix?.window;
     if(!Array.isArray(liveRows)||!liveRows.length||!liveWin){
       setSyncState("empty");
       setSyncMsg("현재 분야의 측정 결과가 비어 있습니다. GenRank.com 원문을 확인하거나 다시 조회하세요.");
       return;
     }
     setSyncState("ok");
     setSyncMsg("최신 측정 자료("+periodLabel(liveWin)+")를 확인했습니다.");
   }catch{
     setSyncState("error");
     setSyncMsg("GenRank API 응답을 받지 못했습니다. 기존 화면을 유지하며 다시 시도할 수 있습니다.");
   }finally{
     clearTimeout(slowTimer);
     clearTimeout(abortTimer);
   }
 }
 const spotlightToken=useMemo(()=>spotlight.length?pack(snapshot(spotlight.map(({row,q})=>({row,q})),dates,false)):"", [spotlight,dates]);
 const spotlightDiverges=spotlight.length===2&&spotlight[0].q.slug!==spotlight[1].q.slug;
 function downloadSpotlightIcs(){
   if(!spotlightToken)return;
   const url=location.origin+route("replay",cat)+"#"+spotlightToken;
   const summary=spotlight.map(({row,q,totalMentions,totalTrials})=>row.name+" · 전체 "+totalMentions+"/"+totalTrials+" / 최다 질문 "+q.text+" "+q.mentions+"/"+q.trials+" "+source("q",q.slug)).join("\n");
   const blob=new Blob([meeting("미결 사건부 · 새 측정 주 다시 풀기",period+"\n"+summary+"\n지난 기록과 대조하세요.",url)],{type:"text/calendar;charset=utf-8"});
   const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="casebook.ics";a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),2000);
   say("7일 뒤 자동 비교 링크를 담은 일정(casebook.ics)을 저장했습니다.");
 }
 const trail=[pool.length,...opened.map((_,i)=>match(opened.slice(0,i+1)).length)];
 const explain=opened.map(i=>target.cells[i].name+" "+target.cells[i].mentions+"/"+target.cells[i].trials).join(" · ");
 return <main className="room">
  <div className="casewrap">
   <div className="mast"><strong><i aria-hidden="true"/>미결 사건부</strong>{Object.hasOwn(topics,cat)&&<a className="lessonlink" href={"/classroom/"+cat}>두 모둠 수업 →</a>}</div>
   {demo&&<p role="status">예시 데이터 · API 키 연결 전 연습용입니다.</p>}
   {stale&&<p role="alert">API 응답이 지연돼 마지막 저장 자료를 표시합니다. <button onClick={()=>location.reload()}>다시 조회</button></p>}
   {savedRevisit&&savedRevisit.week<=week&&<div className="revisit-bar" role="status">
     <span>{savedRevisit.week<week?"지난 측정 주("+savedRevisit.week+")에 저장한 "+savedRevisit.names.join(" · ")+" 기록이 새 측정 주에 열렸습니다.":"저장한 재검증 기록 · "+savedRevisit.names.join(" · ")}</span>
     <a href={route("replay",cat)+"#"+savedRevisit.token}>{savedRevisit.week<week?"이전 결과와 자동 비교 →":"자동 비교 화면 보기 →"}</a>
   </div>}
   <div className="paper">
    <div className="brief">
     <div className="serial">사건 {num(index)}　/　{label}</div>
     <h1>이름을 지웠다.<br/>누구의 기록일까?</h1>
     <p>AI가 언급한 횟수로 숨은 브랜드를 찾으세요. 끝까지 여럿이면 <b>증거 불충분</b>이 정답입니다.</p>
     <div className="weekly">7일 뒤 같은 질문 재검증 · 이번 주 {done.length} / {cases.length}건 해결</div>
     <div className="byline">{catLink}<br/>측정 주 {period}</div>
     <div className="stamp" aria-hidden="true">{solved?"판정 완료":"미결"}</div>
    </div>
    <div className="ledger">
     <div className="ledgerhead"><b>단서를 하나씩 여세요</b><span>언급 / 시도</span></div>
     {target.cells.map((cell,i)=><button key={cell.model_id} className="clue" disabled={solved||opened.includes(i)}
       onClick={()=>{open([...opened,i]);vote("");say("");}}>
       <span>{num(i)}</span>{cell.name}<strong>{opened.includes(i)?cell.mentions+" / "+cell.trials:"열기 ＋"}</strong>
     </button>)}
     <div className="byline">{period} · {catLink}</div>
    </div>
   </div>
   <section className="ballot" aria-live="polite">
    <div className="stickybar">
      <div className="ledgerhead"><b>{solved?"수사 종료":"남은 후보 "+left.length+" / "+pool.length}</b>
        <button className="plain" onClick={()=>start(index)}>처음부터</button></div>
      {opened.length>0&&!solved&&<div className="pinned-clues" aria-label="열어 본 단서">
        {opened.map(i=><span key={i}>{target.cells[i].name} <strong>{target.cells[i].mentions}/{target.cells[i].trials}</strong></span>)}
      </div>}
    </div>
    {!!opened.length&&<div className="trail" aria-label="단서별 남은 후보 수">
      {trail.map((size,i)=><span key={i}>{i>0&&<i aria-hidden="true">→</i>}<b>{size}곳</b></span>)}
    </div>}
    {!solved&&<>
      <p>{opened.length?"열어 본 단서와 모두 일치합니다. 결론을 골라 보세요.":"위에서 AI 하나를 고르면 기록이 다른 후보가 사라집니다."}</p>
      <div className="choices">{left.map(r=><button key={r.id} disabled={!opened.length&&best.length>0} onClick={()=>choose(r.id)}>{r.name}</button>)}
      <button className="cannot" disabled={!opened.length&&best.length>0} onClick={()=>choose("unknown")}>증거 불충분</button></div>
      {pick&&<strong className="inknote">{!complete?"아직 제외할 수 있는 후보가 있어요. 다른 단서도 열어 보세요.":!right&&truth.length>1?"모든 단서를 봐도 같은 기록이 남습니다. 하나로 단정할 수 있을까요?":"한 후보만 남았습니다. 그 이름을 선택하세요."}</strong>}
    </>}
    {solved&&<div className="ruling">
     <h2>{truth.length>1?"증거 불충분":target.name+"의 기록입니다"}</h2>
     <p>{truth.map(brand)}　{truth.length>1?"모든 서비스의 언급 횟수와 시도 수가 같습니다. 이 자료로는 이름을 구별할 수 없습니다.":"남은 모든 후보를 검산했습니다."}</p>
     <p>{period} · {catLink}</p>
     <Reveal cat={cat} key={index} dates={dates} truth={truth} demo={demo}/>
     <p>내가 연 단서 {opened.length}개 · 최소 {best.length}개</p>
     <p>가장 짧은 경로　{best.map(i=>target.cells[i].name).join(" → ")||"단서 없이도 같은 기록"}</p>
     <p>{1<<target.cells.length}가지 조합을 모두 확인했습니다. 최소 경로로도 {truth.length}개가 남습니다.</p>
     <details><summary>단서 한 장을 빼면 누가 돌아올까요?</summary>
      {best.map(i=><p key={i}>{target.cells[i].name} 제외 → {match(best.filter(j=>j!==i)).filter(b=>!truth.includes(b)).map(brand)} 후보로 복귀</p>)}
     </details>
     <a className="next" href={path((index+1)%cases.length)}>다음 사건 열기 →</a>
    </div>}
    {!!opened.length&&<details><summary>누가 왜 제외됐나요? · 원문 확인</summary>
     <p>{period} · {catLink}</p><p>익명 기록　{explain}</p>
     {pool.map(r=>{const i=opened.find(k=>r.cells[k].mentions!==target.cells[k].mentions||r.cells[k].trials!==target.cells[k].trials);
        return <p key={r.id}>{brand(r)}　{i===undefined?"일치":r.cells[i].name+" "+r.cells[i].mentions+"/"+r.cells[i].trials+" · 제외"}</p>;})}
    </details>}
   </section>
   <div className="live-check">
     <span role={syncState==="error"||syncState==="empty"?"alert":"status"}>
       {syncMsg||("실측 API 기준 · "+period+" · "+pool.length+"개 브랜드")}
     </span>
     <div>
       <button type="button" className="plain" disabled={syncState==="loading"} onClick={refreshLive}>
         {syncState==="loading"?"조회 중…":syncState==="error"||syncState==="empty"||syncState==="slow"?"다시 시도":"실측 API 동기화"}
       </button>
       <a href={source("c",cat)} target="_blank" rel="noreferrer">분야 원문 ↗</a>
     </div>
   </div>
   {spotlight.length>0&&<section className="evidence-report" aria-label="이번 주 실측 반전 보고서">
     <div className="serial">이번 주 실측 반전 보고서　/　출처: GenRank.com</div>
     <h2>{spotlightDiverges?"총합은 같아도, 가장 자주 추천된 질문은 다르다":"이번 주 최다 언급 질문 실측 근거"}</h2>
     <p className="lead">{period} 기준 분야 전체 합산은{" "}
       <strong>{spotlight[0].totalMentions} / {spotlight[0].totalTrials}</strong>
       {spotlightDiverges?"으로 두 브랜드가 완전히 같지만, 개별 질문 원자료에서는 전혀 다른 질문이 각각 최다 언급률을 기록했습니다. 총합만 보고 같은 성격의 브랜드로 단정하면 놓치는 사실입니다.":"입니다. 분야 전체 합산과 개별 질문 원자료의 분모 차이를 함께 확인하세요."}</p>
     <div className="evidence-grid">
       {spotlight.map(({row,q,totalMentions,totalTrials})=><article className="evidence-card" key={row.id}>
         <div className="evidence-head">
           <h3><a href={route("brand",row.id)}>{row.name}</a></h3>
           <a href={source("e",row.slug)} target="_blank" rel="noreferrer">GenRank 브랜드 원문 ↗</a>
         </div>
         <div className="evidence-metrics">
           <div><span>분야 전체 {row.cells.length}개 AI 합산</span><strong>{totalMentions} / {totalTrials}</strong></div>
           <div><span>최다 언급 질문 비율</span><strong>{q.mentions} / {q.trials} ({(100*q.mentions/q.trials).toFixed(1)}%)</strong></div>
         </div>
         <p className="evidence-breakdown">{row.cells.map(c=>c.name+" "+c.mentions+"/"+c.trials).join(" · ")}</p>
         <p className="evidence-q"><a href={source("q",q.slug)} target="_blank" rel="noreferrer">{q.text} ↗</a></p>
         <div className="evidence-links">
           <a href={route("question",row.id,q.slug)}>AI별 질문 기록 보기 →</a>
           <a href={route("brand",row.id)}>브랜드 상세 →</a>
         </div>
       </article>)}
     </div>
     <div className="evidence-actions">
       {Object.hasOwn(topics,cat)&&<a className="next" href={route("classroom",cat)}>두 모둠 A/B 코드 대조 수업 시작 →</a>}
       {Object.hasOwn(topics,cat)&&<a href={"/sheets/"+cat+"/"+week+"/1"} target="_blank" rel="noreferrer">3쪽 A4 활동지·해설 PDF ↗</a>}
       <button type="button" onClick={downloadSpotlightIcs}>7일 뒤 자동 비교 일정(.ics) 저장</button>
       <a href={route("replay",cat)+"#"+spotlightToken}>다음 주 자동 비교 열기 →</a>
     </div>
     <p className="byline">같은 AI {spotlight[0].row.cells.length}곳과 같은 기간({period})이 모두 존재하는 개별 질문 중 언급 비율이 가장 높은 기록입니다. 질문별 자료와 분야 전체의 분모는 다를 수 있으며, 언급 횟수만으로 응답 원문이나 품질을 단정할 수 없습니다.</p>
   </section>}
   <section className="brand-ledger" aria-label="이번 주 측정 브랜드 원문 목록">
     <div className="ledgerhead"><b>이번 주 측정 브랜드 원문 ({pool.length}곳)</b><span>{period}</span></div>
     <div className="brand-grid">
       {pool.map(r=><div className="brand-item" key={r.id}>
         <a href={route("brand",r.id)}>{r.name}</a>
         <a href={source("e",r.slug)} target="_blank" rel="noreferrer">GenRank 원문 ↗</a>
       </div>)}
     </div>
     <p className="byline">{catLink} · 각 브랜드 이름으로 상세 분석 페이지를, ‘GenRank 원문’으로 공식 측정 페이지를 바로 열 수 있습니다.</p>
   </section>
   <details className="toolsfold"><summary>사건 바꾸기 · 문제 공유 · 인쇄</summary><div className="casetools">
    <label>사건 선택 <select value={index} onChange={e=>start(Number(e.target.value))}>{cases.map((c,i)=><option key={c.target.id} value={i}>제{num(i)}호 {done.includes(i)?"· 해결":""}</option>)}</select></label>
    <button onClick={share}>문제 링크 복사</button><button onClick={()=>window.print()}>수업 활동지 인쇄</button>
   </div>
   </details><p role="status">{msg}</p>
   <p className="footnote">이번 주 {done.length}건 해결 · 수업 첫 3분, 모둠별로 같은 사건을 풀고 최소 단서를 겨뤄 보세요. 새 측정 주마다 사건과 해결 기록이 새로 시작됩니다. 이 기기에는 해결한 사건 번호만 저장하고, 재검증 기록은 일정 링크에 담습니다.</p>
   <details><summary>이번 주 사건별 주소 열기</summary>
    <nav className="caseindex">{cases.map((r,i)=><a href={path(i)} key={r.target.id}>사건 {num(i)}{done.includes(i)?" · 해결":""}</a>)}</nav>
   </details>
   <details className="sources"><summary>이번 주 {pool.length}개 브랜드에서 서로 다른 기록은 {cases.length}개입니다</summary>
    <p>서비스별 언급 횟수와 시도 횟수를 순서대로 대조합니다. 이 자료가 같아도 답변 내용이나 추천 순위가 같다는 뜻은 아닙니다.</p>
    {cases.filter(c=>c.truth.length>1).map(c=><p key={c.target.id}>{c.truth.map(brand)} · {c.target.cells.map(v=>v.mentions+"/"+v.trials).join(" · ")}</p>)}
    <p>{period} · {catLink}</p>
   </details>
   <footer><a href={route("proof",cat)}>기존 보도자료 교정실 →</a>　<a href={route("category",cat)}>측정 원문 탐색 →</a></footer>
   <section className="printonly"><h2>모둠용 단서 대조표 · 사건 {num(index)}</h2>
    <p>{period} · {label} · 출처: GenRank.com</p>
    <table><thead><tr><th>이름</th>{target.cells.map(c=><th key={c.model_id}>{c.name}</th>)}</tr></thead><tbody>
    {pool.map(r=><tr key={r.id}><td>{r.name}</td>{r.cells.map(c=><td key={c.model_id}>{c.mentions}/{c.trials}</td>)}</tr>)}</tbody></table>
    <p>교사에게 단서를 하나씩 요청하세요. 다른 기록을 지우고 남은 이름과 근거를 적으세요. 이름을 확정할 수 없으면 그 이유를 쓰세요.</p>
    <div><h2>교사용 · 배부 전 이 쪽을 분리하세요</h2><p>{period} · 사건 {num(index)}</p>
    {target.cells.map(c=><p key={c.model_id}>{c.name}　{c.mentions}/{c.trials}</p>)}
    <p>정답　{truth.length>1?"증거 불충분 · ":""}{truth.map(t=>t.name).join(", ")}</p><p>최소 단서　{best.map(i=>target.cells[i].name).join(" / ")}</p></div>
   </section>
  </div>
 </main>;
}
