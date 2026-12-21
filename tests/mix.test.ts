import { expect, it } from "vitest";
import { reversalTest, audienceShare, compare, pairs, route, simulate, source } from "@/lib/mix";
import { meeting } from "@/lib/meeting";
import type { SplitBrandRow } from "@/types/genrank";

function row(id: string, values: number[]): SplitBrandRow {
  return {id,name:id, slug:id, rank:null, previousRank:null, score:null, totalMentions:0,
    totalTrials:0,overallRate:0,globalAvgRate:null,domesticAvgRate:null,gapPctPoints:0,maxSpreadPctPoints:0,
    cells: values.map((n,i)=>({model_id:"m"+i, name:"s"+i, group:i===0?"global":"domestic",
      mentions:n,trials: n<0 ? 0 : 100, rate:n/100}))};
}
const a = row("A",[80,10,30]), b = row("B",[20,60,60]);
const pair = compare(a,b)!;
it("calculates an interior break-even using equal weights within each group",()=>{
  expect(pair.cross).toBeCloseTo(60);
  expect(simulate(pair,60).leader).toBeNull();
  expect(simulate(pair,59).leader).toBe(a);
  expect(simulate(pair,61).leader).toBe(b);
  expect(simulate(pair,0).scores).toEqual([.8,.2]);
  expect(simulate(pair,100).scores).toEqual([.2,.6]);
});
it("never treats ties at endpoints, parallel lines or equal profiles as reversals",()=>{
  for (const r of [row("C",[80,0,0]),row("D",[20,20,20]),row("E",[80,10,30])]) {
    expect(compare(a,r)?.cross).toBeNull();
  }
});
it("ignores missing or invalid observations on either side and requires both groups",()=>{
  expect(compare(a,row("C",[10,30,-1]))?.d).toEqual([.1,.3]);
  expect(compare(a,row("C",[10,30,101]))?.d).toEqual([.1,.3]);
  expect(compare(a,row("C",[-1,20,50]))).toBeNull();
  expect(compare(a,row("C",[30,-1,-1]))).toBeNull();
  expect(compare(a,a)).toBeNull();
});
it("matches observations by service, independently of incoming order",()=>{
  const shuffled = {...b,cells:[...b.cells].reverse()};
  expect(compare(a,shuffled)?.cross).toBe(pair.cross);
});
it("makes the signed point contributions reconcile at every slider position",()=>{
  for(let m=0;m<=100;m++){
    const r = simulate(pair,m);
    expect(r.decisive.reduce((sum,c)=>sum+c.points,0)).toBeCloseTo(r.diff*100,9);
  }
});
it("selects a reversing pair before a large swing without a reversal",()=>{
  expect(pairs([row("C",[0,0,0]),a,b])[0].cross).toBeCloseTo(60);
  expect(pairs([])).toEqual([]);
});
it("rejects malformed audience shares",()=>{
  for(const n of [NaN,-1,1.5,101,Infinity]) expect(()=>simulate(pair,n)).toThrow();
});
it("encodes Korean source slugs and each share path component",()=>{
  expect(source("e","맘스터치")).toBe("https://www.genrank.com/ko-kr/e/"+encodeURIComponent("맘스터치"));
  expect(source("q","a/b")).toContain("/q/a%2Fb");
  expect(route("mix","food","A","B",0)).toBe("/mix/food/A/B/0");
});
it("exports a one-time 10am KST follow-up with the baseline and a link, safe across a year boundary",()=>{
  const ics=meeting("테스트,\n주간 회의", "상세;".repeat(50), "https://example.org/mix/food/A/B/40",new Date("2026-12-31T16:00:00Z"));
  expect(ics).toContain("DTSTART:20270108T010000Z");
  expect(ics).toContain("SUMMARY:테스트\\,\\n주간 회의");
  expect(ics).toContain("URL:https://example.org/mix/food/A/B/40");
  expect(ics.replace(/\r\n /g,"")).toContain("상세\\;".repeat(50));
  for(const line of ics.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
});

it("converts only valid traffic counts into reproducible whole percentage points",()=>{
  expect(audienceShare(2,1)).toBe(33);
  expect(audienceShare(0,7)).toBe(100);
  expect(audienceShare(0,0)).toBeNull();
  expect(audienceShare(2,-1)).toBeNull();
  expect(audienceShare(1.8,6)).toBeNull();
});

it("requires a strict lead and keeps each service denominator fixed",()=>{
  const r = reversalTest(pair,0)!;
  expect(r.total).toBe(61);
  expect(r.behind.name).toBe("B");
  expect(r.newGap).toBeCloseTo(1);
  expect(reversalTest(pair,60)).toBeNull();
  expect(reversalTest(compare(row("X",[100,100]),b)!,0)).toBeNull();
});
it("exhausts the highest marginal gain first and never exceeds missed mentions",()=>{
  const p = compare(row("X",[98,40,40]),row("Y",[100,60,60]))!;
  const r = reversalTest(p,50)!;
  expect(r.plan.map(step=>step.count)).toEqual([2,41]);
  for(const step of r.plan) expect(step.count+step.mentions).toBeLessThanOrEqual(step.trials);
});
it("finds a minimal solution even when trial counts differ",()=>{
  const x=row("X",[11,10,10]);
  const y=row("Y",[12,10,1]);
  y.cells[2].trials=10;
  expect(reversalTest(compare(x,y)!,50)!.total).toBe(2);
  expect(reversalTest(compare(y,x)!,50)!.total).toBe(2);
});

import { audit,opening } from "@/lib/proof";
it("distinguishes a majority, a universal claim and a tie",()=>{
 const x=row("x",[20,20,20]),y=row("y",[15,18,20]);
 expect(audit(x,y)?.holds).toBe(false);
 expect(audit(x,y,"most")?.holds).toBe(true);
 expect(audit(x,y,"never")?.holds).toBe(true);
 expect(audit(x,x)).toBeNull();
 expect(audit(x,row("z",[-1,-1,-1]))).toBeNull();
});
it("compares exact fractions and gives a counterexample to a universal statement",()=>{
 const x=row("x",[20,20,20]), y=row("y",[10,18,10]);
 y.cells[2].trials=25;
 const result=opening([x,y])!;
 expect(result.lost).toBe(1);
 expect(result.evidence[0].x.model_id).toBe("m2");
 expect(result.holds).toBe(false);
});
