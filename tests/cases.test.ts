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
