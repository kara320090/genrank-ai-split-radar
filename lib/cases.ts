import type {SplitBrandRow as Brand} from "@/types/genrank";

export type Suspect=Pick<Brand,"id"|"name"|"slug"|"cells">;
export function makeCases(input:Suspect[]){
 if(!Array.isArray(input)||input.length>80)return [];
 const rows=input.filter(r=>r?.id&&r.id!=="unknown"&&r.slug&&r.name&&Array.isArray(r.cells)&&r.cells.length>0&&r.cells.length<=8&&
   new Set(r.cells.map(c=>c?.model_id)).size===r.cells.length&&r.cells.every(c=>
    c?.name&&c.model_id&&Number.isSafeInteger(c.mentions)&&Number.isSafeInteger(c.trials)&&
    c.trials>0&&c.mentions>=0&&c.mentions<=c.trials));
 if(!rows.length)return [];
 // A partial first row must not exclude all the complete records.
 const groups=new Map<string,Suspect[]>();
 for(const row of rows){
   const key=JSON.stringify(row.cells.map(c=>c.model_id).sort());
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key)!.push(row);
 }
 const cohort=[...groups.values()].sort((a,b)=>b.length-a.length||b[0].cells.length-a[0].cells.length)[0];
 const models=cohort[0].cells.map(c=>c.model_id);
 const pool=cohort
  .map(r=>({...r,cells:models.map(id=>r.cells.find(c=>c.model_id===id)!)}));
 if(pool.length<2||pool.length>80||new Set(pool.map(r=>r.id)).size!==pool.length)return [];
 const sets=Array.from({length:1<<models.length},(_,mask)=>models.map((_,i)=>i).filter(i=>mask&(1<<i))).sort((a,b)=>a.length-b.length);
 const seen=new Set<string>();
 const cases=pool.map(target=>{
   const diff=pool.map(row=>row.cells.reduce((mask,c,i)=>mask|
     (c.mentions!==target.cells[i].mentions||c.trials!==target.cells[i].trials?1<<i:0),0));
   const match=(ids:number[])=>{
     const mask=ids.reduce((m,i)=>m|(1<<i),0);
     return pool.filter((_,k)=>!(diff[k]&mask));
   };
   const truth=match(models.map((_,i)=>i));
   const best=sets.find(s=>match(s).length===truth.length)!;
   return {target,truth,match,best,pool};
 }).filter(c=>{
   if(seen.has(c.target.id))return false;
   c.truth.forEach(t=>seen.add(t.id));return true;
 });
 return cases.sort((a,b)=>b.truth.length-a.truth.length||b.best.length-a.best.length);
}
export type Mystery=ReturnType<typeof makeCases>[number];
export function verdict(c:Mystery,opened:number[],pick:string){
 const complete=c.match(opened).length===c.truth.length;
 const right=pick===(c.truth.length>1?"unknown":c.target.id);
 return {complete,right,solved:complete&&right};
}
