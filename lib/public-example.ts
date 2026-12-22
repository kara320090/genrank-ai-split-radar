import type {SplitBrandRow as Brand} from "@/types/genrank";
import {opening} from "./proof";
import {tippingPoint} from "./redline";
import {review,evidenceText} from "./manuscript";
import {dispatch} from "./dispatch";

export function exampleText(a:Brand,b:Brand){
 return a.name+", 모든 AI에서 "+b.name+"보다 더 자주 언급됐다.\n"+b.name+", "+a.name+" 제치고 압도적 1위!";
}
// One reproducible public edition. No draft, decision, reference or other private input.
export function publicEdition(rows:Brand[],period:string,cat:string,origin:string){
 const hit=opening(rows);
 if(!hit)return null;
 const edge=tippingPoint(hit,"either");
 if(!edge)return null;
 const checked=review(exampleText(hit.a,hit.b),rows,period,new Set(),{
   actions:{0:{mode:"remove"}},budgets:{0:edge.count},modes:{0:"either"}
 });
 const html=dispatch(checked,period,cat);
 if(!html||checked.warnings.length!==1||checked.notes.length!==1)return null;
 const txt=["검토 기록",checked.output,"",evidenceText(checked,new Set(),period,cat,origin)].join("\r\n");
 return {html,txt};
}
export async function editionId(value:string){
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");
}
