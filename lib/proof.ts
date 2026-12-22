import type { SplitBrandRow as Brand } from "@/types/genrank";
import {source,route} from "./mix";

export type Claim = "all"|"most"|"never";
export const words={all:"모든 AI에서",most:"과반의 AI에서",never:"어떤 AI에서도 밀리지 않고"};
export function periodLabel(window:{from_week:string;to_week:string}){
  const {from_week:from,to_week:to}=window;
  if(from===to)return from+" 측정 주";
  const weeks=(Date.parse(to)-Date.parse(from))/604800000+1;
  return from+" ~ "+to+" · "+(Number.isInteger(weeks)&&weeks>1?weeks+"주 ":"")+"누적";
}
export function audit(a:Brand,b:Brand,claim:Claim="all",period=""){
  if(new Set(a.cells.map(c=>c.model_id)).size!==a.cells.length ||
    new Set(b.cells.map(c=>c.model_id)).size!==b.cells.length)return null;
  const evidence=a.cells.flatMap(x=>{
    const y=b.cells.find(c=>c.model_id===x.model_id);
    if(!y||[x,y].some(c=>!Number.isSafeInteger(c.trials)||!Number.isSafeInteger(c.mentions)||c.trials<=0||c.mentions<0||c.mentions>c.trials))return [];
    if(!Number.isSafeInteger(x.trials*y.trials))return [];
    const diff=x.mentions*y.trials-y.mentions*x.trials;
    return [{x,y,diff,delta:100*diff/(x.trials*y.trials)}];
  }).sort((p,q)=>p.delta-q.delta);
  if(!evidence.length||a.id===b.id)return null;
  const n=evidence.length,won=evidence.filter(e=>e.diff>0).length,lost=evidence.filter(e=>e.diff<0).length;
  const tie=n-won-lost;
  const holds=claim==="never"?lost===0:claim==="most"?won*2>n:won===n;
  const line=(period?period+" 기준, ":"")+a.name+" vs "+b.name+" · "+n+"개 공통 AI 서비스 중 "+won+"곳에서 "+a.name+" 언급률 우세, "+tie+"곳 동률, "+lost+"곳에서 "+b.name+" 우세.";
  const {x,y,diff}=evidence[0];
  const reason=x.name+"에서 "+a.name+" "+x.mentions+"/"+x.trials+"회, "+b.name+" "+y.mentions+"/"+y.trials+"회로 "+(diff<0?b.name+" 우세":diff===0?"동률":a.name+" 우세")+".";
  return {a,b,n,won,tie,lost,holds,evidence,line,reason};
}
export function opening(rows:Brand[]){
  for(const a of rows){
    const candidates=rows.flatMap(b=>{const test=audit(a,b);return test&&test.lost&&test.won>test.n/2?[test]:[]});
    if(candidates.length)return candidates.sort((p,q)=>q.won-p.won||p.evidence[0].delta-q.evidence[0].delta)[0];
  }
  for(const a of rows)for(const b of rows){const c=audit(a,b);if(c)return c;}
  return null;
}
export function proofPath(key:string,a:Brand,b:Brand,kind:Claim){
  return route("proof",key,a.id,b.id,kind);
}
export function citation(key:string,a:Brand,b:Brand){
  return ["출처: GenRank.com · "+source("c",key),a.name+" "+source("e",a.slug),b.name+" "+source("e",b.slug)].join("\n");
}
