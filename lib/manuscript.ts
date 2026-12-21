import type {SplitBrandRow as Brand} from "@/types/genrank";
import { audit,type Claim } from "./proof";

// Only replace a complete, unambiguous sentence. Never guess at negation,
// citations, conditions, embedded numbers or a sentence with three entities.
const pattern = /^(.+?)(?:은|는|이|가|,)\s*(모든|과반의|절반이 넘는)\s*AI(?:\s*서비스)?에서\s+(.+?)보다\s+더\s*자주\s*언급(?:되었다|됐다|됐습니다|되었습니다)([.!]?)$/iu;
export function review(input:string,rows:Brand[],period:string){
  const find=(name:string)=>rows.filter(r=>r.name.toLowerCase()===name.trim().toLowerCase());
  const notes:{original:string;result:string;reason:string;ids:string[];claim:Claim;holds:boolean}[]=[];
  const output=input.replace(/[^\n.!?]+[.!?]?/gu,(raw)=>{
    const m=raw.trim().match(pattern);
    if(!m)return raw;
    const a=find(m[1]),b=find(m[3]);
    if(a.length!==1||b.length!==1)return raw;
    const claim=m[2].includes("모든")?"all":"most";
    const result=audit(a[0],b[0],claim);
    if(!result)return raw;
    const {n,won,lost,tie,holds,reason}=result;
    const fixed=period+" 기준, 두 브랜드를 모두 측정한 AI 서비스 "+n+"곳 중 "+won+"곳에서 "+a[0].name+" 언급률이 더 높았다. "+lost+"곳에서는 "+b[0].name+" 언급률이 더 높았고 "+tie+"곳은 동률이었다.";
    notes.push({original:raw.trim(),result:fixed,reason,ids:[a[0].id,b[0].id],claim,holds});
    return raw.replace(raw.trim(),()=>fixed);
  });
  return {output,notes};
}
