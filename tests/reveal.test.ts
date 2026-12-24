import {it,expect} from "vitest";
import {strongestQuestion} from "@/lib/reveal";
import type {EntityOverviewResponse} from "@/types/genrank";
import type {Suspect} from "@/lib/cases";
const row={id:"a",cells:[{model_id:"a"},{model_id:"b"}]} as Suspect;
const dates={from_week:"2026-11-29",to_week:"2026-12-20"};
const models=[{model_id:"b",mentions:1,trials:4},{model_id:"a",mentions:2,trials:4},{model_id:"other",mentions:99,trials:100}];
const q={...dates,slug:"q",text:"question",models};
const env=(...questions:unknown[])=>({entity:{id:"a"},questions}) as EntityOverviewResponse;
it("recomputes only common model counts, preserving matrix order",()=>{
 expect(strongestQuestion(row,env(q),dates)).toMatchObject({mentions:3,trials:8,counts:["2/4","1/4"]});
});
it("ignores partial, impossible, stale, mismatched and duplicated records",()=>{
 for(const bad of [null,{...q,to_week:"2026-12-13"},{...q,models:models.slice(1)},{...q,models:[models[0],models[0]]},{...q,models:[{...models[0],trials:0},models[1]]}]){
  expect(strongestQuestion(row,env(bad),dates)).toBeNull();
 }
 expect(strongestQuestion({...row,id:"b"},env(q),dates)).toBeNull();
});
it("chooses by rate, then by number of trials",()=>{
 const larger={...q,slug:"larger",models:models.map(x=>({...x,mentions:3,trials:8}))};
 const high={...q,slug:"highest",models:models.map(x=>({...x,mentions:1,trials:2}))};
 expect(strongestQuestion(row,env(q,larger),dates)?.slug).toBe("larger");
 expect(strongestQuestion(row,env(q,larger,high),dates)?.slug).toBe("highest");
});
