"use client";
import {useEffect,useRef,useState} from "react";
import {compareFiles,pressBlob,type PressFiles} from "@/lib/download";

export function PressLink({content,ext,title}:{content:string|null;ext:keyof PressFiles;title:string}){
 const [item,set]=useState<{url:string;value:string}>();
 useEffect(()=>{
   if(content===null){set(undefined);return;}
   const url=URL.createObjectURL(pressBlob(content,ext));
   set({url,value:content});
   return ()=>URL.revokeObjectURL(url);
 },[content,ext]);
 if(!item||item.value!==content)return <button className="ink" disabled>{title}</button>;
 return <a className="desklink" download={ext==="html"?"genrank-press.html":"genrank-internal.txt"}
   href={item.url}>{title}</a>;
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
