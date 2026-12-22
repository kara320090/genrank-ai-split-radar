import {publicEdition,editionId} from "@/lib/public-example";
import {it,expect} from "vitest";
import type {SplitBrandRow as Brand} from "@/types/genrank";
import {review,evidenceText} from "@/lib/manuscript";
import {dispatch} from "@/lib/dispatch";
import {compareFiles,pressBlob} from "@/lib/download";
import {stress,resilientLine,tippingPoint} from "@/lib/redline";
import {audit} from "@/lib/proof";

function row(name:string,counts:number[],trials=10){
 return {id:name,name,slug:name,cells:counts.map((mentions,i)=>({model_id:"s"+i,name:"M"+i,mentions,trials}))} as Brand;
}
const rows=[row("하나",[6,8,7,7,7,4]),row("둘",[4,4,4,1,4,5])];
const hit=audit(rows[0],rows[1])!;
const original="하나, 모든 AI에서 둘보다 더 자주 언급됐다.";
const line=original+"\n둘, 압도적 추천 1위!";
const period="기간";
it("finds the exact boundary on six surfaces without modifying any actual counts",()=>{
 const before=JSON.stringify(hit);
 expect(stress(hit,4)).toMatchObject({most:5,floor:4,next:5,all:0});
 expect(stress(hit,5)).toMatchObject({most:5,floor:3,next:8});
 expect(stress(hit,5).removed.map(x=>x.cost)).toEqual([2,3]);
 expect(JSON.stringify(hit)).toBe(before);
});
it("agrees with an independent exhaustive search over every possible retraction",()=>{
 for(const counts of [[1,2,3],[2,3,4],[3,3,1],[4,2,4],[1,1,1]]){
  const h=audit(row("갑",counts,4),row("을",[1,2,0],3))!;
  for(let k=0;k<=12;k++){
   let minimum=3;
   for(let i=0;i<=counts[0];i++)for(let j=0;j<=counts[1];j++)for(let l=0;l<=counts[2];l++){
     if(i+j+l>k)continue;
     const wins=Number((counts[0]-i)*3>4)+Number((counts[1]-j)*3>8)+Number(counts[2]-l>0);
     minimum=Math.min(minimum,wins);
   }
   expect(stress(h,k).floor).toBe(minimum);
  }
 }
});
it("clamps the control, refuses unsupported superiority and handles missing data",()=>{
 expect(stress(hit,-2).floor).toBe(5);
 expect(stress(hit,Infinity).floor).toBe(5);
 expect(resilientLine(hit,period,999)).not.toContain("높았다");
 expect(audit(row("A",[1],0),row("B",[0]))).toBeNull();
 const dup=row("A",[1,2]);dup.cells[1].model_id="s0";
 expect(audit(dup,row("B",[0,1]))).toBeNull();
});
it("recognizes qualifiers, comparison order, polite endings and contextual parentheses",()=>{
 for(const text of ["조사 결과, 하나(조사 대상)는 둘보다 모든 AI에서 언급률이 높았다.",
 "외식 브랜드 하나가 모든 AI에서 둘(비교 대상)에 비해 더 자주 언급됐습니다.",
 "하나, 둘보다 AI 언급률에서 전부 앞선다.",
 "AI 언급률 조사에서 하나가 둘에 비해 과반의 AI 서비스에서 더 자주 언급됩니다."]){
   expect(review(text,rows,period).notes).toHaveLength(1);
 }
});
it("splits a recognized compound, preserving the entire original on hold",()=>{
 const text="조사 결과, 하나(조사 대상), 둘보다 모든 AI에서 더 자주 언급됐고, 둘, 과반의 AI에서 하나보다 언급률이 높았다.";
 const r=review(text,rows,period);
 expect(r.notes.map(n=>n.claim)).toEqual(["all","most"]);
 expect(r.notes.map(n=>n.group)).toEqual([0,0]);
 expect(review(text,rows,period,new Set([0])).output).toBe(text);
 expect(review(text,rows,period,new Set([1])).output).toBe(text);
});
it("never silently changes a quote, condition, mixed metric, or partially understood compound",()=>{
 for(const s of ["하나는 둘보다 가장 많이 추천됐다.","하나, 둘보다 AI 언급률에서 전부 앞선다면 좋겠다.",
 "“"+original+"”", "하나는 모든 AI에서 둘보다 언급률이 높았지만, 통계적으로 의미가 없다.",
 "하나(해외 매장)는 모든 AI에서 둘보다 더 자주 언급됐다."]){
  const r=review(s,rows,period);
  expect(r.output).toBe(s);
  expect(r.notes).toHaveLength(0);
  expect(r.pending).toBeGreaterThan(0);
 }
});
it("blocks unresolved export and removes withdrawn wording from the public copy only",()=>{
 expect(dispatch(review(line,rows,period),period,"food")).toBeNull();
 const r=review(line,rows,period,new Set(),{actions:{0:{mode:"remove"}},budgets:{0:5}});
 expect(r.pending).toBe(0);
 expect(r.output).toContain("적어도 3곳");
 const html=dispatch(r,period,"food")!;
 expect(html).not.toContain("압도적");
 expect(html).not.toContain("모든 AI에서");
 expect(html).toContain("가정 실험");
 expect(html).toContain("6/10");
 expect(html).toContain("https://www.genrank.com/ko-kr/c/food");
 const memo=evidenceText(r,new Set(),period,"food","https://example.org");
 expect(memo).toContain("압도적");
 expect(memo).toContain("최악의 경우 3곳");
});
it("separates cited external evidence from measured facts and escapes HTML in both",()=>{
 const text="<img src=x onerror=alert(1)>\n"+line;
 const reviewed=(reference:string)=>review(text,rows,period,new Set(),{actions:{0:{mode:"source",reference}}});
 expect(dispatch(reviewed("  "),period,"food")).toBeNull();
 const html=dispatch(reviewed("</pre><script>evil</script>"),period,"food")!;
 expect(html).toContain("담당자 제공 근거");
 expect(html).not.toContain("<script>");
 expect(html).not.toContain("<img");
 expect(html).toContain("&lt;script&gt;");
});
it("blocks empty files, unexamined text and held failing comparisons",()=>{
 expect(dispatch(review("내용 없음",rows,period),period,"food")).toBeNull();
 expect(dispatch(review("유일!",rows,period,new Set(),{actions:{0:{mode:"remove"}}}),period,"food")).toBeNull();
 expect(dispatch(review(original,rows,period,new Set([0])),period,"food")).toBeNull();
});

it("compares retraction, restoration and the adversarial mix against an exhaustive oracle",()=>{
 for(const [x,y] of [[2,5],[5,2],[3,4],[4,4]]){
  for(let a=0;a<=x;a++)for(let b=0;b<=y;b++){
   const h=audit(row("X",[a],x),row("Y",[b],y))!;
   for(const mode of ["retract","restore","either"] as const){
    let required=Infinity;
    for(let i=0;i<=a;i++)for(let j=0;j<=y-b;j++){
     if((mode==="retract"&&j)||(mode==="restore"&&i))continue;
     if((a-i)*y<=(b+j)*x)required=Math.min(required,i+j);
    }
    expect(stress(h,0,mode).all).toBe(required);
    if(required)expect(stress(h,required-1,mode).floor).toBe(1);
    expect(stress(h,required,mode).floor).toBe(0);
   }
  }
 }
});
it("carries the selected correction direction to the printable report",()=>{
 const r=review(original,rows,period,new Set(),{budgets:{0:5},modes:{0:"restore"}});
 const html=dispatch(r,period,"food")!;
 expect(html).toContain("둘 누락만 복원");
 expect(html).toContain("4/10 → 6/10");
 expect(html).not.toContain("언급만 취소");
});

it("explains the pivotal edit and distinguishes a tie from a reversal",()=>{
 expect(tippingPoint(hit,"either")).toMatchObject({left:6,right:4,count:5,from:4,to:3});
 expect(tippingPoint(hit,"restore")!.witness).toContain("둘 6/10 → 7/10 (동률)");
 expect(tippingPoint(audit(row("가",[2],3),row("나",[1],2))!,"either")!.witness).toContain("나 1/2 → 2/2 (역전)");
 expect(tippingPoint(audit(row("가",[1]),row("나",[2]))!,"restore")).toBeNull();
});
it("matches both actual file bytes independent of order and OS suffixes",async()=>{
 const value={html:"<p>본문</p>",txt:"원고"};
 const page=new File([pressBlob(value.html,"html")],"교정본 (1).html");
 const note=new File([pressBlob(value.txt,"txt")],"기록.TXT");
 expect(await compareFiles(value,[note,page])).toBe(true);
 expect(await compareFiles(value,[page,page])).toBe(false);
 expect(await compareFiles({...value,txt:"변경"},[page,note])).toBe(false);
 expect(await compareFiles({...value,html:null},[page,note])).toBe(false);
 expect(await compareFiles(value,[page,new File(["원고"],"기록.txt")])).toBe(false);
});

it("reproduces just the fixed public edition and detects any change",async()=>{
 const pack=publicEdition(rows,period,"food","https://example.org")!;
 expect(pack.html).toContain("5번째 정정 예시");
 expect(pack.html).not.toContain("압도적");
 expect(pack.txt).toContain("압도적");
 expect(await editionId(pack.txt)).not.toBe(await editionId(pack.txt+" "));
 expect(publicEdition([],period,"food","https://example.org")).toBeNull();
});
