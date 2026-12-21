import { expect,it } from "vitest";
import {review} from "@/lib/manuscript";
import type {SplitBrandRow} from "@/types/genrank";
const item=(id:string,name:string,counts:number[])=>({id,name,cells:counts.map((mentions,i)=>({model_id:"m"+i,name:"AI"+i,trials:10,mentions}))}) as SplitBrandRow;
const rows=[item("a","브랜드가",[6,5,1]),item("b","BBQ",[1,3,2])];
const sentence="브랜드가는 모든 AI에서 BBQ보다 더 자주 언급됐다.";
it("only revises the matched sentence and preserves layout",()=>{
 const result=review("서론입니다.\n  "+sentence+"  맺음말!",rows,"측정 기간");
 expect(result.notes[0].holds).toBe(false);
 expect(result.output.startsWith("서론입니다.\n  측정 기간")).toBe(true);
 expect(result.output.endsWith("  맺음말!")).toBe(true);
 expect(result.output).toContain("3곳 중 2곳");
});
it("recognizes more than one scoped statement",()=>{
 const result=review(sentence+" "+sentence.replace("모든","과반의"),rows,"기간");
 expect(result.notes.map(n=>n.holds)).toEqual([false,true]);
});
it("leaves ambiguous, negated or unsupported statements untouched",()=>{
 for(const s of [sentence.replace("됐다","되지 않았다"),"아마 "+sentence,sentence.replace("BBQ","KFC"),"123.45",sentence.replace("더 자주","덜")]){
  expect(review(s,rows,"측정").output).toBe(s);
  expect(review(s,rows,"측정").notes).toHaveLength(0);
 }
});
it("never substitutes unknown, repeated or ambiguous entities",()=>{
 expect(review(sentence,[...rows,rows[1]],"측정").notes).toHaveLength(0);
 expect(review(sentence.replace("BBQ","브랜드가"),rows,"측정").notes).toHaveLength(0);
});
