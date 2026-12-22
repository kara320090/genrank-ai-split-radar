"use client";
import {useState} from "react";
import type {Note} from "@/lib/manuscript";
import {stress,tippingPoint,resilientLine,type Scenario} from "@/lib/redline";

export function StressProof({note,period,index,apply}:{note:Note;period:string;index:number;apply:(n:number|undefined,mode:Scenario)=>void}){
  const {hit,budget,held}=note;
  const [value,set]=useState(budget??tippingPoint(hit,note.mode)?.count??1);
  const [mode,select]=useState<Scenario>(note.mode);
  const trial=stress(hit,value,mode);
  const point=tippingPoint(hit,mode);
  if(!point)return null;
  const {a,b,n,won}=hit;
  const selected=budget===trial.budget&&mode===note.mode;
  const {count:threshold,left,right,leftN,rightN,first}=point;
  const target=trial.all?"모든":trial.most?"과반":"우세";
  const name="언급 정정 건수 "+(index+1);
  return <section className="simulation">
    <div className="folio"><b>정정 실험</b><span>가정 · 관측값은 그대로</span></div>
    <h4>정정 몇 건에 ‘{target}’ 표현이 바뀔까요?</h4>
    <p className="scenarioIntro">한 번에 한 브랜드의 언급만 1건 고칩니다. 둘 다 고치면 2건이에요.</p>
    <div className="casepick">
      <div>{first.name} · 실측 {a.name} {left}/{leftN} vs {b.name} {right}/{rightN}</div>
      <button aria-pressed={mode==="retract"} onClick={()=>{select("retract");set(1)}}>
        {a.name} 오집계 빼기<strong>{left} → {left-1}건</strong></button>
      <button aria-pressed={mode==="restore"} onClick={()=>{select("restore");set(1)}}>
        {b.name} 누락 더하기<strong>{right} → {right+1}건</strong></button>
      <button aria-pressed={mode==="either"} onClick={()=>{select("either");set(1)}}>두 오류가 섞였다면?</button>
      <small>잘못 센 것과 빠뜨린 것이 섞여도 {a.name}가 최소 몇 곳에서 앞서는지 계산해요.</small>
    </div>
    <p className="oneEdit" aria-live="polite">{mode==="either"?(leftN===rightN?"여기서는 빼든 더하든 차이가 1건 줄어요. ":"언급률 차이가 더 많이 줄어드는 쪽을 골라요. "):""}
      1건 예시　{a.name} {left-Number(!first.restore)}/{leftN} vs {b.name} {right+Number(first.restore)}/{rightN}</p>
    <div className="turnpoint" aria-label="표현이 바뀌는 두 경우">
      <button aria-pressed={trial.budget===threshold-1} onClick={()=>set(threshold-1)}>{threshold-1}건까지 · 최소 {point.from}/{n}곳<strong>‘{target}’ 유지</strong></button>
      <span aria-hidden="true">→</span>
      <button aria-pressed={trial.budget===threshold} onClick={()=>set(threshold)}>{threshold}건이면 · 최소 {point.to}/{n}곳<strong>‘{target}’ 보장 못 함</strong></button>
    </div>
    <p className="witness">{point.witness}</p>
    <div className="costbar">
      <button disabled={!trial.budget} aria-label={name+" 줄이기"} onClick={()=>set(trial.budget-1)}>−</button>
      <input aria-label={name} type="range" value={trial.budget} min={0} max={trial.max} onChange={e=>set(Number(e.target.value))}/>
      <button disabled={trial.budget===trial.max} aria-label={name+" 늘리기"} onClick={()=>set(trial.budget+1)}>+</button>
      <strong>{trial.budget}건</strong>
    </div>
    <div aria-live="polite" className="resultline">
      <div className="strike" aria-hidden="true">{Array.from({length:n},(_,i)=>
        <i key={i} className={i<trial.floor?"kept":i<won?"gone":""}/>)}</div>
      <p>관측 {won}곳 우세 → 최소 <strong>{trial.floor}곳</strong> 우세 / {n}곳</p>
      <p className="proposal">{resilientLine(hit,period,trial.budget,mode)}</p>
    </div>
    <button className="applyline" disabled={held} onClick={()=>apply(selected?undefined:trial.budget,mode)}>
      {held?"교정 적용을 먼저 선택하세요":selected?"적용됨 · 실측 문장으로 복귀":"이 표현을 "+(index+1)+"번에 적용"}</button>
    {budget!==undefined&&!selected&&<p>현재 교정본은 {note.mode==="retract"?a.name+" 취소":note.mode==="restore"?b.name+" 복원":"둘 중 하나씩"} {budget}건 기준입니다. 적용을 누르면 바뀝니다.</p>}
    <details><summary>왜 {threshold}건인가요?</summary>
      <p>양쪽의 시도 수를 고정합니다. 적은 정정으로 동률이 되거나 뒤지는 곳부터 계산합니다. 확률이나 예측은 아닙니다.</p>
      {stress(hit,threshold,mode).removed.map((c,i)=><p key={i}>{c.name} · {c.brand}　{c.before}/{c.trials} → {c.after}/{c.trials} ({c.restore?"+":"−"}{c.cost}건)　상대 {c.other}/{c.otherTrials}</p>)}
      <p>이 조합에서는 {threshold}건째에 ‘{target}’ 표현이 깨집니다. {threshold-1}건까지는 어떻게 고쳐도 유지됩니다.</p>
    </details>
  </section>;
}
