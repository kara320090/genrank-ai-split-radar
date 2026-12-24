import {strongestQuestion,type WindowDates} from "./reveal";
import type {Suspect} from "./cases";
import type {EntityOverviewResponse} from "@/types/genrank";
export type Evidence={row:Suspect;q:NonNullable<ReturnType<typeof strongestQuestion>>};
export function snapshot(data:Evidence[],dates:WindowDates,demo:boolean){
 return {demo,from:dates.from_week,to:dates.to_week,models:data[0].row.cells.map(c=>c.model_id).sort(),
  items:data.map(({row,q})=>({id:row.id,name:row.name,slug:q.slug,text:q.text,m:q.mentions,n:q.trials}))};
}
export type Snapshot=ReturnType<typeof snapshot>;
export function pack(x:Snapshot){
 return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(x))))
 .replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
}
export function unpack(text:string,demo:boolean):Snapshot|null{
 if(!/^[\w-]{10,6000}$/.test(text))return null;
 try{
  const b64=text.replaceAll("-","+").replaceAll("_","/");
  const padded=b64+"=".repeat((4-(b64.length%4))%4);
  const raw=atob(padded);
  const x:Snapshot=JSON.parse(new TextDecoder().decode(Uint8Array.from(raw,c=>c.charCodeAt(0))));
  const str=(v:unknown)=>typeof v==="string"&&v.length>0&&v.length<=200;
  if(x.demo!==demo||![x.from,x.to].every(t=>typeof t==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(t)&&Number.isFinite(Date.parse(t)))||x.from>x.to||
     !Array.isArray(x.models)||!x.models.length||x.models.length>8||!x.models.every(str)||
     new Set(x.models).size!==x.models.length||!Array.isArray(x.items)||![1,2].includes(x.items.length)||
     !x.items.every(i=>str(i.id)&&str(i.slug)&&str(i.name)&&str(i.text)&&Number.isSafeInteger(i.m)&&Number.isSafeInteger(i.n)&&i.m>=0&&i.m<=i.n&&i.n>0)||
     new Set(x.items.map(i=>i.id)).size!==x.items.length)return null;
  return x;
 }catch{return null}
}
export function compareWeek(x:Snapshot,i:number,row:Suspect,env:EntityOverviewResponse,dates:WindowDates){
 const old=x.items[i];
 if(row.id!==old.id||x.to>dates.to_week||
    Date.parse(x.to)-Date.parse(x.from)!==Date.parse(dates.to_week)-Date.parse(dates.from_week)||
    JSON.stringify(x.models)!==JSON.stringify(row.cells.map(c=>c.model_id).sort())||!Array.isArray(env?.questions))return null;
 const top=strongestQuestion(row,env,dates);
 const current=strongestQuestion(row,{...env,questions:env.questions.filter(q=>q?.slug===old.slug)},dates);
 if(!top)return null;
 const delta=current?100*(current.mentions/current.trials-old.m/old.n):null;
 return {top,current,delta,changed:old.slug!==top.slug};
}
