import {it,expect} from "vitest";
import type {SplitBrandRow as Brand} from "@/types/genrank";
import {cover,rehearsal} from "@/lib/coverage";
import {audit,periodLabel,type Claim} from "@/lib/proof";
import {review,evidenceText} from "@/lib/manuscript";

const row=(name:string,values:number[],rank=1)=>({
  name,id:name,slug:name,rank,cells:values.map((mentions,i)=>({
    model_id:"s"+i,name:"AI"+i,trials:10,mentions
  }))
}) as Brand;
function testCase(counts:number[],claim:Claim="all"){
  return {hit:audit(row("하나",counts),row("둘",counts.map(()=>5),2),claim)!,claim};
}
const rows=[row("하나",[2,7,9]),row("둘",[3,3,3],2)];
const window={from_week:"2026-11-29",to_week:"2026-12-20"};
const period=periodLabel(window);
const text="하나, 모든 AI에서 둘보다 더 자주 언급됐다.";
it("includes both endpoints and counts weeks inclusively",()=>{
  expect(period).toBe("2026-11-29 ~ 2026-12-20 · 4주 누적");
  expect(periodLabel({...window,from_week:window.to_week})).toBe("2026-12-20 측정 주");
  expect(audit(rows[0],rows[1],"all",period)?.line).toContain(period);
});
it("finds the shared witness even when the strongest ones differ",()=>{
  const c=cover([testCase([1,4,8]),testCase([9,4,1])])!;
  expect(c.min).toBe(1);
  expect(c.plan(1).selected).toEqual(["AI1"]);
  expect(c.plan(0).score).toBe(0);
});
it("finds a better proof than greedy largest set first",()=>{
  const c=cover([[1,1,9],[1,1,9],[1,9,1],[1,9,1],[9,1,9],[9,9,1]].map(x=>testCase(x)))!;
  expect(c.plan(1).score).toBe(4);
  expect(c.plan(2).selected).toEqual(["AI1","AI2"]);
  expect(c.min).toBe(2);
});
it("requires ceil(n/2) distinct nonwins to refute a majority",()=>{
 for(const counts of [[5,4,6,7],[5,4,6,7,3]]){
   const c=cover([testCase(counts,"most")])!;
   expect(c.min).toBe(Math.ceil(counts.length/2));
   expect(c.plan(c.min-1).proofs[0].complete).toBe(false);
   expect(c.plan(c.min).proofs[0].complete).toBe(true);
 }
});
it("distinguishes a strict lead from no losses",()=>{
  const c=cover([testCase([5,7]),testCase([5,7],"never")])!;
  expect(c.failed).toBe(1);
  expect(cover([testCase([5,7],"never")])?.min).toBe(0);
  expect(cover([testCase([5,4],"never")])?.plan(1).selected).toEqual(["AI1"]);
});
it("handles no data or oversized model lists without unbounded enumeration",()=>{
  expect(cover([])).toBeNull();
  expect(cover([testCase(Array(13).fill(3))])).toBeNull();
});
it("filters ties in rank and excludes incomplete pairs from rehearsal",()=>{
 const r=rehearsal([...rows,row("셋",[0,1,4],2),row("넷",[2,2],4)],"all");
 expect(r.cases).toHaveLength(2);
 expect(r.skipped).toBe(4);
});
it("leaves unsupported claims intact, including missing or ambiguous entities",()=>{
 for(const s of ["하나가 둘보다 압도적 1위!","유일한 브랜드.","하나, 모든 AI에서 둘보다 높지 않았다.","셋, 모든 AI에서 둘보다 더 자주 언급됐다."]){
  const r=review(s,rows,period);
  expect(r.output).toBe(s);
  expect(r.warnings).toHaveLength(1);
  expect(r.notes).toHaveLength(0);
 }
 expect(review("하나와 둘은 전부 1위",rows,period).warnings[0].pair).toEqual(rows);
});
it("supports polite language, negatives with universal scope and strict majority",()=>{
 const r=review("하나는 전 AI 서비스에서 둘보다 언급률이 높았습니다. 하나, 모든 AI에서 둘보다 언급률이 낮지 않았다. 하나, 과반의 AI에서 둘보다 더 자주 언급됐습니다.",rows,period);
 expect(r.notes.map(n=>[n.claim,n.holds])).toEqual([["all",false],["never",false],["most",true]]);
 expect(review("하나, 과반의 AI에서 둘보다 언급률이 낮지 않았다.",rows,period).notes).toHaveLength(0);
});
it("preserves skipped and unmatched sentences and exports verifiable evidence",()=>{
 const skip=new Set([0]);
 const r=review([text,text,"  우리만 1위!"].join("\n"),rows,period,skip);
 expect(r.output.startsWith(text+"\n"+period)).toBe(true);
 expect(r.output).not.toContain("0곳은 동률");
 expect(r.output.endsWith("\n  우리만 1위!")).toBe(true);
 const memo=evidenceText(r,skip,period,"demo","https://example.org");
 for(const value of ["보류","수동 확인 1건","2/10","7/10","9/10","https://example.org/proof/demo/","https://www.genrank.com/ko-kr/c/demo",period])expect(memo).toContain(value);
});
