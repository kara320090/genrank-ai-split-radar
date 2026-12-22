import {audit, type Claim} from "./proof";
import type {SplitBrandRow as Brand} from "@/types/genrank";

type Hit = NonNullable<ReturnType<typeof audit>>;
export type Case = {hit:Hit; claim:Claim};

// Find the smallest common set of source pages proving every failed statement.
// A majority fails only when at least ceil(n/2) distinct services do not win.
export function cover(cases:Case[]){
  const names = new Map(cases.flatMap(({hit})=>hit.evidence.map(({x})=>[x.model_id,x.name] as const)));
  const ids = Array.from(names.keys()).sort();
  if(!ids.length || ids.length>12) return null;
  const bit=(id:string)=>1<<ids.indexOf(id);
  const failed=cases.flatMap(({hit,claim},index)=>{
    if(hit.holds)return [];
    const flags=hit.evidence.filter(e=>claim==="never"? e.diff<0:e.diff<=0);
    const mask=flags.reduce((bits,e)=>bits|bit(e.x.model_id),0);
    return [{index,hit,claim,mask,flags,need:claim==="most"?Math.ceil(hit.n/2):1}];
  });
  const size=new Uint8Array(1<<ids.length);
  const best=Array.from({length:ids.length+1},()=>({score:-1,mask:0}));
  for(let set=0;set<size.length;set++){
    if(set)size[set]=size[set&(set-1)]+1;
    const k=size[set];
    const score=failed.reduce((count,t)=>count+Number(size[t.mask&set]>=t.need),0);
    if(score>best[k].score)best[k]={score,mask:set};
  }
  const min=best.findIndex(b=>b.score===failed.length);
  function plan(budget:number){
    const k=Number.isFinite(budget)?Math.min(ids.length,Math.max(0,Math.floor(budget))):min;
    const {mask,score}=best[k];
    const selected=ids.filter(id=>mask&bit(id)).map(id=>names.get(id)!);
    const proofs=failed.map(t=>{
      const witnesses=t.flags.filter(e=>mask&bit(e.x.model_id)).slice(0,t.need);
      return {...t,witnesses,complete:witnesses.length===t.need};
    });
    return {selected,score,proofs};
  }
  return {min,plan,failed:failed.length,models:ids.length};
}

// Synthetic headlines, never claims attributed to the brands.
export function rehearsal(rows:Brand[],claim:Claim){
  const ranked=rows.filter(r=>r.rank!==null).sort((a,b)=>a.rank!-b.rank!);
  const n=new Set(rows.flatMap(r=>r.cells.map(c=>c.model_id))).size;
  const cases:Case[]=[];
  let skipped=0;
  for(const [i,a] of ranked.entries()) for(const b of ranked.slice(i+1)){
    const hit=audit(a,b,claim);
    if(!hit||hit.n!==n||a.rank===b.rank)skipped++;
    else cases.push({hit,claim});
  }
  return {cases,skipped,summary:cover(cases)};
}
