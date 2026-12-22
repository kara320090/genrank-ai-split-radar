"use client";
import {useEffect,useState,useMemo} from "react";
import type {SplitBrandRow as Brand} from "@/types/genrank";
import {review,evidenceText,type Decision} from "@/lib/manuscript";
import {HeadlineQuiz} from "./HeadlineQuiz";
import {ProofFiles} from "./ProofFiles";
import type {Scenario} from "@/lib/redline";
import {dispatch} from "@/lib/dispatch";
import {route,source} from "@/lib/mix";
import {proofPath} from "@/lib/proof";
import {DraftPlan,PressTest,Experiment} from "./ProofPlan";
import {StressProof} from "./StressProof";

import {exampleText,publicEdition} from "@/lib/public-example";
import {PressLink,CheckDownloads} from "./PressDownloads";

export function CopyDesk({rows,period,cat,a,b}:{rows:Brand[];period:string;cat:string;a:Brand;b:Brand}){
 const [sample]=useState(()=>exampleText(a,b));
 const [text,edit]=useState(sample);
 const [skip,preserve]=useState<Set<number>>(new Set());
 const [actions,decide]=useState<Record<number,Decision>>({});
 const [budgets,setBudgets]=useState<Record<number,number>>({});
 const [modes,setModes]=useState<Record<number,Scenario>>({});
 const [revised,revise]=useState(false);
 const [status,report]=useState("");
 const [manual,show]=useState("");
 const checked=review(text,rows,period,skip,{actions,budgets,modes});
 const {output,notes,warnings,pending,untouched}=checked;
 const issues=notes.filter(n=>!n.holds).length;
 const ready=!!output.trim()&&!pending&&!!(notes.length||warnings.length);
 function reset(){revise(false);report("");show("");}
 function set(next:string){edit(next);preserve(new Set());decide({});setBudgets({});setModes({});reset();}
 function record(){return evidenceText(checked,skip,period,cat,location.origin);}
 async function copy(){
   const content=record();
   try{await navigator.clipboard.writeText(content);report("수정안과 검토 기록을 복사했습니다.");}
   catch{show(content);report("아래 기록을 선택해 직접 복사하세요.");}
 }
 const [origin,setOrigin]=useState("");
 useEffect(()=>setOrigin(location.origin),[]);
 const html=ready?dispatch(checked,period,cat):null;
 const txt=[pending?"검토 중":"검토 기록",output,"",evidenceText(checked,skip,period,cat,origin)].join("\r\n");
 const publicPack=useMemo(()=>origin&&cat==="services-restaurant-brands"&&!period.startsWith("[예시]")?
   publicEdition(rows,period,cat,origin):null,[origin,cat,period,rows]);
 const isExample=publicPack?.html===html&&publicPack?.txt===txt;
 const [local,preferLocal]=useState(false);
 function choose(i:number,value:Decision){decide({...actions,[i]:value});reset();}
 function toggle(group:number){
   const next=new Set(skip);
   if(next.has(group))next.delete(group);else next.add(group);
   preserve(next);reset();
 }
 const sample2="조사 결과, "+a.name+"(조사 대상), "+b.name+"보다 모든 AI에서 더 자주 언급됐고, "+b.name+", 과반의 AI에서 "+a.name+"보다 언급률이 높았다.";
 const formatInfo=<details className="syntax"><summary>지원 문형과 원고 처리 범위</summary>
    <p>예문은 가상의 주장입니다. 이 분야의 브랜드 두 개를 정확히 적고 ‘모든 AI에서’, ‘과반의 AI에서’, ‘AI 언급률에서 전부 앞선다’처럼 비교하세요. 복문은 두 절이 모두 명확할 때만 함께 교정합니다.</p>
    <p>추천과 언급은 다릅니다. 인용, 부정, 해석이 모호한 표현은 직접 검토하세요. 새로고침하거나 다른 화면으로 이동하면 입력 내용이 초기화됩니다. 파일로 저장한 기록은 남습니다.</p>
    {(text===sample||!text)&&<button onClick={()=>set(sample2)}>복문 예문으로 바꾸기</button>}
    {text===sample2&&<button onClick={()=>set(sample)}>기본 예문으로 돌아가기</button>}
 </details>;
 return <section className="copydesk" id="copydesk">
   <h2>‘과반’은 몇 건까지 버틸까요?</h2>
   <div className="deck"><p>보도자료를 붙여 넣으세요. 언급 몇 건이 정정돼도 쓸 수 있는 표현을 찾아 드립니다.</p>
    <a href="#single">한 문장 검산 ↓</a></div>
   <div className="deskgrid">
    <div className="draft">
      <div className="folio"><label htmlFor="manuscript">01　{text===sample||text===sample2?"검토용 가상 원고":"내 원고"}</label>
       <button onClick={()=>set(text?"":sample)}>{text?"비우기":"예문 채우기"}</button></div>
      <textarea id="manuscript" rows={4} value={text} maxLength={5000} onChange={e=>set(e.target.value)}
       placeholder={sample.split("\n")[0]}/>
      <div className="folio"><small>기기에서 처리 · 원고 편집 시 선택 초기화</small><small>{text.length}/5000</small></div>
      <div className="counts" aria-live="polite">검산 {notes.length}건　·　수정 필요 {issues}건　·　수동 확인 {warnings.length}건</div>
      {formatInfo}
      <div className="decisions" id="decisions">
      {warnings.map((w,i)=><div className={"caution"+(w.resolved?" resolved":"")} key={i}>
        <b>{w.resolved?(w.decision.mode==="remove"?"제외 예정":"담당자 근거 기록"):"수동 확인"}　·　{w.keyword}</b>
        <p>{w.original}</p><p>{w.why} {w.pair&&<a href={proofPath(cat,...w.pair,"all")} target="_blank" rel="noreferrer">언급 근거만 확인 ↗</a>}</p>
        <div className="stops">{(["hold","remove","source"] as const).map((mode,j)=>
          <button key={mode} aria-pressed={mode===w.decision.mode} onClick={()=>choose(i,{mode,reference:w.decision.reference})}>{["보류","문구 제외","별도 근거 기록"][j]}</button>)}</div>
        {w.decision.mode==="source"&&<label>담당자가 확인한 출처와 날짜 · 자동 검증 안 됨
          <input type="text" value={w.decision.reference??""} maxLength={300} placeholder="자료명과 근거를 적어 주세요"
            onChange={e=>choose(i,{mode:"source",reference:e.target.value})}/></label>}
      </div>)}
      </div>
      {text===sample&&notes.length===1&&<HeadlineQuiz hit={notes[0].hit} period={period} cat={cat}/>}
      <DraftPlan key={text} notes={notes} cat={cat} period={period}/>
    </div>
    <div className="corrections" id="corrections">
     <div className="folio"><b>02　{revised?"교정본":"문장별 교정"}</b><span className="periodAgain">{period}</span></div>
     {revised?<><p className="revisedText">{output.trim()||"남아 있는 문장이 없습니다."}</p>
       <button onClick={reset}>적용 취소</button></>:!notes.length?
       <p className="empty">{warnings.length?"수동 확인 항목의 처리 방법을 선택하세요.":"비교문을 붙여 넣거나 예문을 채워 보세요."}</p>:
       notes.map((n,i)=><div key={i} className="checkline">
         <div className="folio"><b className={n.holds?"ok":""}>{i+1}　{n.held?"보류":n.holds?"표본 내 성립":"수정 필요"}</b>
           {n.group===i&&<label><input type="checkbox" checked={!n.held} onChange={()=>toggle(n.group)}/>{n.compound?"복문 함께 적용":"교정 적용"}</label>}</div>
         <p className="before">{n.original}</p>
         <p className="why">{n.reason} <a href={route("proof",cat,...n.ids,n.claim)} target="_blank" rel="noreferrer">검산표 ↗</a></p>
         <p className="after">{n.held?"원문 유지":n.result}</p>
         <StressProof key={text+i} note={n} period={period} index={i} apply={(value,mode)=>{
            setModes({...modes,[i]:mode});
            const next={...budgets};if(value===undefined)delete next[i];else next[i]=value;
            setBudgets(next);reset();
         }}/>
       </div>)}
    </div>
   </div>
   {(notes.length>0||warnings.length>0)&&<section className="handover" id="handover">
     <div className="folio"><b>03　{pending?"미해결 "+pending+"건":!output.trim()?"남은 문장 없음":"표시된 항목 처리 완료"}</b>
       <a href={source("c",cat)} target="_blank" rel="noreferrer">GenRank.com · {period} ↗</a></div>
     {pending>0&&<p>{warnings.some(w=>!w.resolved)&&<a href="#decisions">수동 확인 항목 처리 ↑　</a>}
      {notes.some(n=>n.held&&!n.holds)&&<button onClick={()=>{preserve(new Set());reset();}}>보류한 교정 모두 적용</button>}
      미해결 문구를 처리하면 근거 부록을 받을 수 있습니다.</p>}
     <p>검사 밖 문장 조각 {untouched}개는 직접 확인하세요. 별도 근거는 담당자 기록으로만 표시합니다.</p>
     <div className="docActions">
        {!revised&&<button className="ink" onClick={()=>{revise(true);document.getElementById("corrections")?.scrollIntoView();}}>교정본 보기 ↑</button>}
        <PressLink example={isExample&&!local} content={html} ext="html" title="교정본 + 근거 부록 받기 ↓"/>
        <button onClick={copy}>결재용 기록 복사</button>
        <PressLink example={isExample&&!local} content={origin?txt:null} ext="txt" title="내부 기록 TXT ↓"/>
     </div>
     <small>HTML은 인쇄용, TXT는 제외한 원문까지 담은 내부용입니다. 다운로드 목록에 없으면 아래 보관함에서 두 파일을 저장하고 여세요.</small>
     {isExample&&<p>공개 예문과 일치합니다. <button aria-pressed={local} onClick={()=>preferLocal(!local)}>
       {local?"공개 예문 링크로 전환":"기기용 저장으로 전환"}</button></p>}
     <CheckDownloads html={html} txt={txt}/>
     <p role="status">{status}</p>
     {manual&&<textarea aria-label="복사용 기록" value={manual} readOnly onFocus={e=>e.target.select()}/>}
   </section>}
   <ProofFiles ready={ready} files={()=>({html,txt})}/>
   <PressTest rows={rows} cat={cat}/><Experiment rows={rows} cat={cat} period={period}/>
 </section>;
}
