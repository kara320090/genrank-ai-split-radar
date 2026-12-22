import type {SplitBrandRow as Brand} from "@/types/genrank";
import {citation,proofPath} from "./proof";
import {cover} from "./coverage";
import {source} from "./mix";
import {clauses,warningFor,type Comparison} from "./language";
import {resilientLine,stressMemo,type Scenario} from "./redline";

export type Decision={mode:"hold"|"remove"|"source";reference?:string};
export type Edits={actions?:Record<number,Decision>;budgets?:Record<number,number>;modes?:Record<number,Scenario>};
export type Note=Comparison & {
  original:string;result:string;holds:boolean;reason:string;ids:string[];
  group:number;compound?:string;budget?:number;mode:Scenario;held:boolean;
};
type Warning=NonNullable<ReturnType<typeof warningFor>> & {decision:Decision;resolved:boolean};
function factual(hit:Comparison["hit"],period:string){
  const {won,lost,tie,n}=hit;
  const parts=[won && won+"곳에서 "+hit.a.name+" 언급률이 더 높았다.",
    lost && lost+"곳에서 "+hit.b.name+" 언급률이 더 높았다.",
    tie && tie+"곳은 동률이었다."].filter(Boolean);
  return period+" 기준, 두 브랜드를 모두 측정한 AI 서비스 "+n+"곳 중 "+parts.join(" ");
}

export function review(input:string,rows:Brand[],period:string,skip=new Set<number>(),edits:Edits={}){
  const notes:Note[]=[];
  const warnings:Warning[]=[];
  let untouched=0;
  const output=input.replace(/[^\n.!?。！？]+[.!?。！？]?/gu,(raw)=>{
    const original=raw.trim();
    if(!original)return raw;
    const parsed=clauses(original,rows);
    if(!parsed){
      const warning=warningFor(original,rows);
      if(!warning){untouched++;return raw;}
      const decision=edits.actions?.[warnings.length]??{mode:"hold"};
      const resolved=decision.mode==="remove" || (decision.mode==="source" && !!decision.reference?.trim());
      warnings.push({...warning,decision,resolved});
      return decision.mode==="remove"?raw.replace(original,""):raw;
    }
    const group=notes.length;
    const held=parsed.some((_,i)=>skip.has(group+i));
    const results=parsed.map(part=>{
      const {hit}=part;
      const budget=edits.budgets?.[notes.length];
      const mode=edits.modes?.[notes.length]??"retract";
      const result=budget===undefined?factual(hit,period):resilientLine(hit,period,budget,mode);
      notes.push({...part,group,held,result,budget,mode,reason:hit.reason,ids:[hit.a.id,hit.b.id],holds:hit.holds});
      return result;
    });
    return held?raw:raw.replace(original,()=>results.join(" "));
  });
  const pending=warnings.filter(w=>!w.resolved).length+notes.filter(n=>n.held&&!n.holds).length;
  return {output,notes,warnings,pending,untouched};
}
export type Review=ReturnType<typeof review>;
export function evidenceText(reviewed:Review,_skip:Set<number>,period:string,cat:string,origin:string){
  const {notes,warnings,untouched,pending}=reviewed;
  const summary=cover(notes);
  const plan=summary?.plan(summary.min);
  const brief=plan?.score?[
    "반례를 확인할 최소 서비스 "+plan.selected.length+"곳 · "+plan.selected.join(", "),
    ...plan.proofs.map(t=>(t.index+1)+"번 근거  "+t.witnesses.map(e=>e.x.name).join(", "))
  ]:[];
  return ["배포 전 검토 기록 · "+period,"GenRank.com "+source("c",cat),
    ...brief,"미해결 "+pending+"건 · 검사 밖 "+untouched+"개 문장 조각은 별도 확인",
    "수동 확인 "+warnings.length+"건 · 담당자가 적은 외부 근거는 자동 검증하지 않음",
    ...warnings.map(({original,keyword,decision,resolved})=>
      (resolved?decision.mode==="remove"?"제외":"외부 근거 기록 · "+decision.reference:"확인 필요")+" ["+keyword+"] "+original),
    ...notes.flatMap(({hit,original,compound,result,claim,holds,budget,mode,held},i)=>[
      "",(i+1)+". "+(holds?"표본 내 성립":"수정 필요"),"원문  "+(compound??original),
      held?"보류  원문 유지":"교정  "+result,
      ...(!held&&budget!==undefined?[stressMemo(hit,budget,mode)]:[]),
      ...hit.evidence.map(({x,y})=>x.name+"  "+hit.a.name+" "+x.mentions+"/"+x.trials+"  "+hit.b.name+" "+y.mentions+"/"+y.trials),
      citation(cat,hit.a,hit.b),"최신 자료로 다시 검산  "+origin+proofPath(cat,hit.a,hit.b,claim)
    ])].join("\r\n");
}
