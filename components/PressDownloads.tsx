"use client";
import {useEffect,useRef,useState} from "react";
import {compareFiles,pressBlob,type PressFiles} from "@/lib/download";

import {editionId} from "@/lib/public-example";
export function PressLink({example,content,ext,title}:{example:boolean;content:string|null;ext:keyof PressFiles;title:string}){
 const filename=ext==="html"?"genrank-press.html":"genrank-internal.txt";
 const [request,clicked]=useState("");
 const [item,set]=useState<{url:string;value:string;example:boolean}>();
 useEffect(()=>{
   if(content===null){set(undefined);return;}
   const url=URL.createObjectURL(pressBlob(content,ext));
   let active=true;
   if(example){
     editionId(content).then(id=>{
       if(active)set({url:"/example/"+filename+"?edition="+id,value:content,example});
     }).catch(()=>{if(active)set({url,value:content,example});});
   }else set({url,value:content,example});
   return ()=>{active=false;URL.revokeObjectURL(url);};
 },[content,ext,example,filename]);
 if(!item||item.value!==content||item.example!==example)return <button className="ink" disabled>{title}</button>;
 return <div className="getpress"><a className="desklink" download={example?undefined:filename}
   onClick={()=>clicked(item.url)} href={item.url}>{title}</a>
   {request===item.url&&<small role="status">저장 요청 · {filename}<br/>목록에 없으면 <a href="#archive">보관함에 저장하고 열기 ↓</a></small>}
 </div>;
}

export function CheckDownloads({html,txt}:PressFiles){
 const [msg,say]=useState("");
 const current=useRef(0);
 useEffect(()=>{current.current++;say("");},[html,txt]);
 if(!html)return null;
 async function verify(files:File[]){
   const id=++current.current;
   say("비교 중…");
   try{
     const ok=await compareFiles({html,txt},files);
     if(id===current.current)say(ok?"검증 완료 · HTML과 TXT 모두 현재 원본과 바이트 단위로 일치합니다.":
       "일치하지 않습니다. 같은 교정본에서 받은 HTML과 TXT를 하나씩 선택하세요.");
   }catch{if(id===current.current)say("파일을 읽지 못했습니다. 다시 선택하세요.");}
 }
 return <div className="filecheck">
   <label>내려받은 두 파일 대조하기
     <input className="sr-only" type="file" multiple accept=".html,.txt" onChange={e=>{
       const files=Array.from(e.target.files??[]);e.target.value="";void verify(files);
     }}/>
   </label>
   <p>저장한 HTML과 TXT를 함께 선택하세요. 이 기기에서만 비교합니다.</p>
   <p className={msg.startsWith("검증 완료")?"matched":""} role="status">{msg}</p>
 </div>;
}
