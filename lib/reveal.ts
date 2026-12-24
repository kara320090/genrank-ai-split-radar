import type {EntityOverviewResponse} from "@/types/genrank";
import type {Suspect} from "./cases";
export type WindowDates={from_week:string;to_week:string};
export function strongestQuestion(row:Suspect, data:EntityOverviewResponse, window:WindowDates) {
 if(!data?.entity||data.entity.id!==row.id||!Array.isArray(data.questions))return null;
 const results=data.questions.flatMap(q=>{
  if(!q?.slug||!q.text||!Array.isArray(q.models)||q.from_week!==window.from_week||q.to_week!==window.to_week)return [];
  const models=q.models.filter(m=>m&&row.cells.some(c=>c.model_id===m.model_id));
  if(models.length!==row.cells.length||new Set(models.map(m=>m.model_id)).size!==models.length||
    models.some(m=>!Number.isSafeInteger(m.trials)||!Number.isSafeInteger(m.mentions)||m.trials<=0||m.mentions<0||m.mentions>m.trials))return [];
  const counts=row.cells.map(c=>models.find(m=>m.model_id===c.model_id)!);
  const trials=counts.reduce((sum,m)=>sum+m.trials,0);
  const mentions=counts.reduce((sum,m)=>sum+m.mentions,0);
  return [{slug:q.slug,text:q.text,mentions,trials,counts:counts.map(m=>m.mentions+"/"+m.trials)}];
 });
 return results.sort((a,b)=>b.mentions/b.trials-a.mentions/a.trials||b.trials-a.trials)[0]??null;
}
