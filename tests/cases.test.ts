import {it,expect} from "vitest";
import {makeCases,verdict} from "@/lib/cases";
function row(id:string,values:number[],n=8){
 return {id,slug:id,name:id,cells:values.map((mentions,i)=>({model_id:String(i),name:"agent"+i,mentions,trials:n,rate:mentions/n,group:"global" as const}))};
}
const sample=[row("a",[2,3]),row("b",[2,3]),row("c",[2,2]),row("d",[3,3])];
it("does not reward guessing the twin before excluding every decoy",()=>{
 const cases=makeCases(sample);
 expect(cases.length).toBe(3);
 expect(cases[0].best).toEqual([0,1]);
 expect(verdict(cases[0],[1],"unknown").solved).toBe(false);
 expect(verdict(cases[0],[0,1],"a").solved).toBe(false);
 expect(verdict(cases[0],[0,1],"unknown").solved).toBe(true);
});
it("respects trial counts, missing data, order and duplicate IDs",()=>{
 const rev=row("r",[2,3]);rev.cells.reverse();
 expect(makeCases([sample[0],rev])[0].truth).toHaveLength(2);
 expect(makeCases([sample[0],row("r",[2,3],9)])).toHaveLength(2);
 expect(makeCases([sample[0],sample[0]])).toEqual([]);
 expect(makeCases([row("r",[9,1]),sample[0]])).toEqual([]);
 expect(makeCases([])).toEqual([]);
});
it("finds a shortest complete proof for every case among all binary records",()=>{
 const rows=Array.from({length:32},(_,i)=>row("id"+i,[0,1,2,3,4].map(b=>(i>>b)&1)));
 for(const c of makeCases(rows)){
  expect(c.best.length).toBe(5);
  expect(verdict(c,c.best,c.target.id).solved).toBe(true);
  expect(c.match(c.best.slice(1))).toHaveLength(2);
 }
});

import {divide,checkList,discussion} from "@/lib/lesson";
it("ignores a partial first row and malformed cells",()=>{
 const bad={...row("bad",[1,2]),cells:[null]} as unknown as typeof sample[0];
 expect(makeCases([row("partial",[1]),bad,...sample])[0].pool).toHaveLength(4);
 expect(makeCases([bad,{...bad,cells:null} as unknown as typeof bad])).toEqual([]);
});
it("refuses to pretend cooperation helps for one-clue cases",()=>{
 expect(divide(makeCases([sample[0],sample[2]])[0])).toBeNull();
});
it("keeps both decoys until the teams exchange their lists",()=>{
 const c=makeCases(sample)[0], [a,b]=divide(c)!;
 expect(a.names.map(r=>r.id)).toEqual(["a","b","c"]);
 expect(b.names.map(r=>r.id)).toEqual(["a","b","d"]);
 expect(checkList(["b","a","c"],a).ok).toBe(true);
 expect(checkList(["a","d"],a).extra).toEqual(["d"]);
 expect(checkList(["a","a"],a).missing).toHaveLength(2);
 expect(discussion(c)).toContain("a와 b");
});
it("splits every 5-clue binary mystery without leaking the joint answer",()=>{
 const rows=Array.from({length:32},(_,i)=>row("id"+i,[0,1,2,3,4].map(b=>(i>>b)&1)));
 for(const c of makeCases(rows)){
  const [a,b]=divide(c)!;
  expect(a.names.length).toBeGreaterThan(1);
  expect(b.names.length).toBeGreaterThan(1);
  expect(a.names.filter(r=>b.names.includes(r))).toEqual(c.truth);
  expect(a.ids.filter(i=>b.ids.includes(i))).toEqual([]);
  expect(discussion(c)).toContain(c.target.cells[c.best[0]].name);
 }
});

import {getDemoMatrix} from "@/lib/demo-data";
import {analyzeCategorySplit} from "@/lib/analytics";
it("lets a teacher rehearse both roles offline with the labeled demo",()=>{
 const rows=analyzeCategorySplit(getDemoMatrix("services-restaurant-brands")!,null).rows;
 const c=makeCases(rows)[0];
 const [a,b]=divide(c)!;
 expect(a.names.length).toBeGreaterThan(c.truth.length);
 expect(b.names.length).toBeGreaterThan(c.truth.length);
 expect(a.names.filter(r=>b.names.includes(r))).toEqual(c.truth);
});
