import {audit,type Claim} from "./proof";
import type {SplitBrandRow as Brand} from "@/types/genrank";

export type Comparison={hit:NonNullable<ReturnType<typeof audit>>;claim:Claim};
const risk=/가장\s*많이|추천|선두|독보적|압도적|유일|1\s*위|최초|전부|모든|과반|절반이 넘는|전\s*AI|항상|100\s*%|언급률|앞섰|앞선|더\s*자주\s*언급/iu;
const qualifier=/(모든|전|과반의?|절반이 넘는)\s*AI(?:\s*서비스)?에서/iu.source;
const higher=/(?:더\s*자주\s*언급(?:되었다|됐다|된다|됐습니다|되었습니다|됩니다)|언급률(?:이|에서)\s*(?:더\s*)?(?:높(?:았다|다|았습니다|습니다)|앞(?:선다|섰다|섰습니다|섭니다))|언급률이\s*낮지\s*않(?:았다|다|았습니다|습니다))/iu.source;
const targetPattern=/(.{1,90}?)(?:보다|에\s*비해)/u.source;
const first=new RegExp("^"+qualifier+"\\s+"+targetPattern+"\\s+"+higher+"$","iu");
const last=new RegExp("^"+targetPattern+"\\s+"+qualifier+"\\s+"+higher+"$","iu");
const across=/^(.{1,90}?)(?:보다|에\s*비해)\s*AI(?:\s*서비스)?\s*언급률(?:에서|이)\s*(?:전부|모두)\s*앞(?:선다|섰다|섰습니다|섭니다)$/iu;
const prefix=/^(?:AI\s*언급률\s*(?:조사|분석)에서|외식\s*브랜드|프랜차이즈\s*브랜드|조사\s*결과)[,，]?\s+/iu;
const parenthetical=/^\s*\((?:외식 브랜드|프랜차이즈|비교 대상|조사 대상|브랜드)\)\s*/u;

function parse(body:string,rows:Brand[]):Comparison|null{
  const text=body.replace(prefix,"").trim();
  const starts=rows.filter(r=>r.name && text.toLowerCase().startsWith(r.name.toLowerCase()) &&
    /^(?:은|는|이|가|,|，)\s*/u.test(text.slice(r.name.length).replace(parenthetical,"")));
  if(starts.length!==1)return null;
  const a=starts[0];
  const rest=text.slice(a.name.length).replace(parenthetical,"").replace(/^(?:은|는|이|가|,|，)\s*/u,"");
  const front=first.exec(rest),back=last.exec(rest),full=across.exec(rest);
  if(!front&&!back&&!full)return null;
  const label=front?.[1]??back?.[2]??"모든";
  const target=(front?.[2]??back?.[1]??full![1]).trim();
  const other=rows.filter(r=>r.name && target.slice(0,r.name.length).toLowerCase()===r.name.toLowerCase()
    && target.slice(r.name.length).replace(parenthetical,"").trim()==="");
  if(other.length!==1)return null;
  const majority=/과반|절반/u.test(label);
  const negative=/낮지\s*않/u.test(rest);
  if(negative&&majority)return null;
  const claim=negative?"never":majority?"most":"all";
  const hit=audit(a,other[0],claim);
  return hit?{hit,claim}:null;
}

// A compound is atomic. Do not change one clause while guessing the others.
export function clauses(original:string,rows:Brand[]){
  if(/[?"“”‘’'「」？]/u.test(original))return null;
  const body=original.replace(/[.!。！]$/u,"");
  const segments=body.split(/(?:,\s*그리고\s+|;\s*|(?<=언급됐|언급되었|높았|앞섰)(?:으며|고|지만),?\s+)/u);
  const parts=[];
  for(const [i,raw] of segments.entries()){
    const fragment=raw.trim();
    const standalone=i<segments.length-1 && /(?:언급됐|언급되었|높았|앞섰)$/u.test(fragment)?fragment+"다":fragment;
    const parsed=parse(standalone,rows);
    if(!parsed)return null;
    parts.push({...parsed,original:segments.length===1?original:standalone+".",compound:segments.length>1?original:undefined});
  }
  return parts;
}

export function warningFor(original:string,rows:Brand[]){
  const keyword=original.match(risk)?.[0];
  if(!keyword)return null;
  const lower=original.toLowerCase();
  const matches=rows.filter(r=>r.name&&lower.includes(r.name.toLowerCase()))
    .sort((a,b)=>lower.indexOf(a.name.toLowerCase())-lower.indexOf(b.name.toLowerCase()));
  const pair:[Brand,Brand]|undefined=matches.length===2 && audit(matches[0],matches[1])?[matches[0],matches[1]]:undefined;
  const why=/추천|1\s*위|선두|최초|유일|가장\s*많이/u.test(original)
    ?"언급 횟수만으로 추천·순위·유일성을 확인할 수 없습니다."
    :"비교 대상이나 문장의 범위를 확정할 수 없습니다.";
  return {original,keyword,pair,why};
}
