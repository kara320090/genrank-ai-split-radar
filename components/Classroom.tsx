"use client";
import {useEffect,useMemo,useState} from "react";
import {makeCases,type Mystery,type Suspect} from "@/lib/cases";
import {checkList,divide,discussion,topics,type Slip} from "@/lib/lesson";
import {Ticket,AnswerBoard} from "./AnswerBoard";
import {Reveal} from "./Reveal";
import {source,route} from "@/lib/mix";
import {unpack} from "@/lib/revisit";

type SavedRevisit={week:string;period:string;token:string;names:string[]};
type Props={dates:{from_week:string;to_week:string};rows:Suspect[];cat:string;label:string;period:string;week:string;demo:boolean;stale:boolean;available:string[]};
const names=(list:Suspect[])=>list.map(r=>r.name).join(" · ");
const clue=(r:Suspect,i:number)=>r.cells[i].mentions+" / "+r.cells[i].trials;
const both=(s:Slip[])=>s[0].names.filter(r=>s[1].names.includes(r));
const number=(id:number)=>String(id+1).padStart(2,"0");

function Sheet({slip,c,stamp}:{slip:Slip;c:Mystery;stamp:string}){
 const [picked,set]=useState<string[]>([]),[report,show]=useState(false);
 const {missing,extra,ok}=checkList(picked,slip);
 return <article className={"worksheet group"+slip.team}>
  <h2>{slip.team} 모둠 · 수사 기록</h2>
  <p>{stamp}</p>
  <p>익명 기록과 모든 숫자가 같은 이름을 고르세요. 언급 수 / 시도 수입니다. 이름을 고른 뒤 코드를 선생님께 알려 주세요.</p>
  <table>
   <thead><tr><th>이름</th>{slip.ids.map(i=><th key={i}>{c.target.cells[i].name}</th>)}</tr>
    <tr><th>익명 기록</th>{slip.ids.map(i=><th key={i}>{clue(c.target,i)}</th>)}</tr></thead>
   <tbody>{c.pool.map(r=><tr key={r.id} className={picked.includes(r.id)?"checked":""}>
    <th scope="row"><label><input type="checkbox" checked={picked.includes(r.id)}
     onChange={e=>{set(e.target.checked?[...picked,r.id]:picked.filter(id=>id!==r.id));show(false)}}/> {r.name}</label></th>
    {slip.ids.map(i=><td key={i}>{clue(r,i)}</td>)}</tr>)}</tbody>
  </table>
  <section className="paperless">
   {picked.length>0&&<Ticket stamp={stamp} c={c} team={slip.team} picked={picked}/>}
   <button className="next" onClick={()=>show(true)}>내 명단 확인 · {picked.length}개</button>
   <p role="status">{report&&(ok?"대조 완료! "+names(slip.names)+" — 다른 모둠과 겹치는 이름을 찾아보세요.":(extra.length?"다시 볼 이름 "+names(c.pool.filter(r=>extra.includes(r.id)))+"　":"")+(missing.length?"놓친 후보 "+missing.length+"개":""))}</p>
  </section>
  <p>상대 모둠과 겹치는 후보를 적으세요. 하나로 좁힐 수 없다면 어떤 증거가 더 필요할까요?</p>
 </article>;
}

export function Classroom({dates,rows,cat,label,period,week,demo,stale,available}:Props){
 const rounds=useMemo(()=>makeCases(rows).filter(c=>c.best.length>=2),[rows]);
 const [index,change]=useState(0),[team,assign]=useState(""),[step,reveal]=useState(0),[msg,say]=useState("");
 const [savedRevisit,setSavedRevisit]=useState<SavedRevisit|null>(null);
 useEffect(()=>{
  try{
   const raw=JSON.parse(localStorage.getItem("revisit-"+cat+"-"+demo)||"null");
   if(raw&&typeof raw.token==="string"&&typeof raw.week==="string"&&Array.isArray(raw.names)&&unpack(raw.token,demo)){
    setSavedRevisit(raw as SavedRevisit);
   }
  }catch{}
 },[cat,demo]);
 useEffect(()=>{
  function read(){
   const q=new URLSearchParams(location.hash.slice(1));
   const id=Number(q.get("round")),side=q.get("team")||"";
   if(!q.size){assign("");change(0);reveal(0);say("");return}
   if(q.get("week")!==week||!Number.isInteger(id)||id<1||id>rounds.length||!["","A","B"].includes(side)){
    assign("expired");return;
   }
   assign(side);change(id-1);reveal(0);say("");
  }
  read();window.addEventListener("hashchange",read);return()=>window.removeEventListener("hashchange",read);
 },[week,rounds]);
 const c=rounds[index],slips=c&&divide(c);
 const path="/classroom/"+cat;
 const page=(i:number)=>path+"#week="+week+"&round="+(i+1);
 const nav=<nav aria-label="수업 분야">{Object.entries(topics).filter(([k])=>available.includes(k)).map(([key,title])=>
   <a key={key} href={"/classroom/"+key} aria-current={key===cat?"page":undefined}>{title}</a>)}</nav>;
 const ref=<a href={source("c",cat)} target="_blank" rel="noreferrer">GenRank.com · {label} ↗</a>;
 if(!slips||!period||team==="expired")return <main className="room lesson"><div className="casewrap">
  <h1>{team==="expired"?"활동지의 주차나 사건 번호가 달라졌습니다.":!period?"API에서 측정 자료를 불러오지 못했습니다.":"이번 자료에는 두 모둠이 함께 풀 사건이 없습니다."}</h1>
  <p>단서 한 장으로 풀리는 문제는 모둠 수업에서 제외합니다. 최신 링크를 받거나 다른 분야를 열어 주세요.</p>
  {nav}<a href={path}>이번 주 수업 다시 열기</a>　<a href="/">혼자 풀기</a>　{ref}
 </div></main>;
 const stamp=label+" · 사건 "+number(index)+" · "+period+" · GenRank.com"+(demo?" (예시)":"");
 const solution=both(slips);
 const result=(solution.length>1?"증거 불충분 · ":"")+names(solution);
 const student=slips.find(s=>s.team===team);
 async function copy(s:Slip){
  const url=location.origin+page(index)+"&team="+s.team;
  try{await navigator.clipboard.writeText(url);say(s.team+" 모둠 활동지 링크를 복사했습니다.")}
  catch{say("이 주소를 복사하세요　"+url)}
 }
 function start(i:number){change(i);say("");reveal(0);history.replaceState(null,"",page(i));}
 return <main className="room lesson"><div className="casewrap">
  <header className="mast"><strong><i aria-hidden="true"/>미결 사건부</strong><a href="/">혼자 풀기 ↗</a></header>
  {demo&&<p role="status">예시 데이터로 진행하는 연습 수업입니다.</p>}
  {stale&&<p role="alert">응답이 지연되어 마지막 저장 자료를 씁니다. <button onClick={()=>location.reload()}>다시 조회</button></p>}
  {!student&&savedRevisit&&savedRevisit.week<=week&&<div className="revisit-bar" role="status">
   <span>{savedRevisit.week<week?"지난 측정 주("+savedRevisit.week+")에 저장한 "+savedRevisit.names.join(" · ")+" 기록이 새 측정 주에 열렸습니다.":"저장한 재검증 기록 · "+savedRevisit.names.join(" · ")}</span>
   <a href={route("replay",cat)+"#"+savedRevisit.token}>{savedRevisit.week<week?"이전 결과와 자동 비교 →":"자동 비교 화면 보기 →"}</a>
  </div>}
  {student?<Sheet key={stamp+team} slip={student} c={c} stamp={stamp}/>:<>
   <div className="lessonnav">{nav}<label>사건 선택　<select value={index} onChange={e=>start(Number(e.target.value))}>
    {rounds.map((r,i)=><option value={i} key={r.target.id}>제{number(i)}호</option>)}</select></label></div>
   <section className="board">
    <div className="serial">교사용　/　{label}　/　{index+1}번째 사건 · 총 {rounds.length}건</div>
    <h1>{step<3?"두 명단에 모두 있는 이름은?":result}</h1>
    <p>{step===0?"활동지를 나눠 주고 두 코드를 입력하세요. 종이 수업에서는 정답 명단을 한 장씩 열어 보세요.":step===1?"B 모둠은 어떤 이름을 지울 수 있나요?":step===2?"한 이름을 확정할 수 있는지 손을 들어 표결하세요.":discussion(c)}</p>
    <div className="envelopes">{slips.map((s,i)=><article key={s.team} className={"group"+s.team}>
     <h2>{s.team} 모둠 <small>단서 {s.ids.length}장</small></h2>
     {step>i?<><p>{s.ids.map(j=>c.target.cells[j].name+" "+clue(c.target,j)).join(" · ")}</p>
      <div className="roster">{s.names.map(r=>step<3?<span key={r.id}>{demo?r.name:<a href={source("e",r.slug)} target="_blank" rel="noreferrer">{r.name} ↗</a>}</span>:solution.includes(r)?<b key={r.id}>{demo?r.name:<a href={source("e",r.slug)} target="_blank" rel="noreferrer">{r.name} ↗</a>}</b>:<del key={r.id}>{r.name}</del>)}</div></>:
      <><p>익명 기록에 맞는 후보를 찾아 다른 모둠과 비교하세요.</p><button onClick={()=>copy(s)}>{s.team} 활동지 링크 복사</button> <a href={page(index)+"&team="+s.team} target="_blank" rel="noreferrer">열기 ↗</a></>}
    </article>)}</div>
    <p role="status">{msg}</p>
    <AnswerBoard key={stamp} stamp={stamp} c={c} slips={slips} demo={demo} showSolution={()=>{reveal(3);window.scrollTo({top:0,behavior:"smooth"})}}/>
    <div className="controls"><button className="next" onClick={()=>{say("");if(step<3)reveal(step+1);else start((index+1)%rounds.length)}}>
     {["A 정답 명단 공개","B 정답 명단 공개","판정과 토론 질문 공개","다음 사건으로"][step]} →</button>
     {step>0&&<button className="plain" onClick={()=>start(index)}>다시 가리기</button>}
     <a href={"/sheets/"+cat+"/"+week+"/"+(index+1)} target="_blank" rel="noreferrer">활동지·해설 PDF ↗</a>
     <button className="plain" onClick={()=>window.print()}>바로 인쇄</button>
    </div>
   </section>
   {step===3&&<section className="ruling" aria-live="polite">
    <h2>두 명단을 대조한 근거</h2>
    <p>A {slips[0].names.length}개와 B {slips[1].names.length}개 중 {solution.length}개가 겹칩니다. 단서 {c.target.cells.length}개를 전부 써도 결과는 같습니다.</p>
    {solution.map(r=><p key={r.id}><a href={source("e",r.slug)} target="_blank" rel="noreferrer">{r.name} ↗</a> {r.cells.map((_,i)=>clue(r,i)).join(" · ")}</p>)}
    <p>언급 횟수만으로 답변 내용이나 품질을 알 수 없습니다.</p>
    <Reveal cat={cat} key={stamp} dates={dates} truth={c.truth} demo={demo}/>
   </section>}
   <section className="printonly">
    {slips.map(s=><Sheet key={s.team} slip={s} c={c} stamp={stamp}/>)}
    <article><h2>교사용 해설 · 배부 전에 분리하세요</h2><p>{stamp}</p>
     {slips.map(s=><p key={s.team}>{s.team} 모둠　{names(s.names)}</p>)}<p>판정　{result}</p><p>{discussion(c)}</p>
     {c.best.map(i=><p key={i}>{c.target.cells[i].name} 단서를 빼면 {names(c.match(c.best.filter(j=>j!==i)).filter(r=>!solution.includes(r)))}도 남습니다.</p>)}</article>
   </section>
  </>}
  <footer>{ref}　측정 주 {period} · 이름을 수집하지 않습니다. 코드는 이 사건의 선택 항목만 담습니다.</footer>
 </div></main>;
}
