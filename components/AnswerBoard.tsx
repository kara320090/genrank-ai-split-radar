"use client";
import {useState} from "react";
import {answerCode,readCode,compareTeams} from "@/lib/answers";
import {source} from "@/lib/mix";
import type {Mystery,Suspect} from "@/lib/cases";
import type {Slip,Team} from "@/lib/lesson";

export function Ticket({stamp,c,team,picked}:{stamp:string;c:Mystery;team:Team;picked:string[]}){
 const [copied,set]=useState("");
 const code=answerCode(stamp,c,team,picked);
 return <div className="ticket"><div>교사에게 전달할 코드 <strong>{code}</strong></div>
  <button disabled={!picked.length} onClick={async()=>{
    try{await navigator.clipboard.writeText(code);set(code)}catch{set("manual")}
  }}>{copied===code?"복사 완료":"코드 복사"}</button>
  {copied==="manual"&&<span>표시된 코드를 읽어 주세요.</span>}
 </div>;
}
export function AnswerBoard({stamp,c,slips,demo,showSolution}:{stamp:string;c:Mystery;slips:[Slip,Slip];demo:boolean;showSolution:()=>void}){
 const [codes,set]=useState(["",""]);
 const [a,b]=slips.map(({team},i)=>readCode(stamp,c,team,codes[i]));
 const results=a&&b?compareTeams(a,b,slips):null;
 const list=(rows:Suspect[])=>rows.length?rows.map(r=>demo?<span key={r.id}>{r.name} </span>:<a key={r.id} href={source("e",r.slug)} target="_blank" rel="noreferrer">{r.name} ↗</a>):"없음";
 return <section className="compare">
  <h2>우리 반의 실제 선택</h2>
  <p>학생 화면의 코드를 한 칸씩 입력하세요. 수정한 코드를 넣으면 바로 다시 대조합니다.</p>
  <div className="inputs">{slips.map(({team},i)=><label key={team}>{team} 모둠
   <input value={codes[i]} aria-label={team+" 모둠 코드"} placeholder={team+"-000-000"} maxLength={28} autoComplete="off" spellCheck={false}
    onChange={e=>set(codes.map((v,j)=>j===i?e.target.value.toUpperCase():v))}/>
   <small>{!codes[i]?"입력 대기":(i?b:a)?"확인됨":"주차·사건·모둠과 코드를 확인하세요"}</small>
  </label>)}</div>
  <div aria-live="polite">{results&&<>
   <div className="intersection"><strong>공통 후보 {results.common.length}개</strong><p>{list(results.common)}</p></div>
   <p><b>A만 선택　</b>{list(results.onlyA)}</p><p><b>B만 선택　</b>{list(results.onlyB)}</p>
   {results.clean?<p className="matchOK">두 명단 모두 단서와 일치합니다.</p>:<>
    <h3>다시 확인할 단서</h3>
    {results.feedback.map(({team,missing,extra},i)=><div key={team}>
     {!!missing.length&&<p>{team}에서 빠진 후보　{list(missing)}</p>}
     {extra.map(r=>{
      const j=slips[i].ids.find(k=>r.cells[k].mentions!==c.target.cells[k].mentions||r.cells[k].trials!==c.target.cells[k].trials)!;
      const v=r.cells[j],t=c.target.cells[j];
      return <p key={r.id}>{team}에서 잘못 고른 {demo?r.name:<a href={source("e",r.slug)} target="_blank" rel="noreferrer">{r.name} ↗</a>} · {v.name} {v.mentions}/{v.trials} ≠ 익명 {t.mentions}/{t.trials}</p>;
     })}
    </div>)}
   </>}
   <button className="next" onClick={showSolution}>실제 기록과 대조하고 판정하기 →</button>
  </>}</div>
  {codes.some(Boolean)&&<button className="plain" onClick={()=>set(["",""])}>두 코드 지우기</button>}
 </section>;
}
