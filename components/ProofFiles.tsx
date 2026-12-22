"use client";
import {useEffect,useState} from "react";

import {pressBlob} from "@/lib/download";
import {PressLink} from "./PressDownloads";
const filenames=["press-with-sources.html","press-proof.txt"] as const;
const shelf="press-editions";
type Edition={id:string;date:string};
type Proof={html:string;txt:string;size:number;date:string};
async function library(){
 return (await navigator.storage.getDirectory()).getDirectoryHandle(shelf,{create:true});
}
async function readBack(item:Edition){
 const folder=await (await library()).getDirectoryHandle(item.id);
 const data=await Promise.all(filenames.map(async name=>(await folder.getFileHandle(name)).getFile()));
 return {html:await data[0].text(),txt:await data[1].text(),size:data[0].size+data[1].size,date:item.date};
}
export function ProofFiles({ready,files}:{ready:boolean;files:()=>{html:string|null;txt:string}}){
 const [history,list]=useState<Edition[]>([]);
 const [proof,view]=useState<Proof>();
 const [msg,say]=useState("");
 const [busy,lock]=useState(false);
 useEffect(()=>{
   try{
     const items=JSON.parse(localStorage.getItem(shelf)??"[]");
     if(Array.isArray(items))list(items.filter(e=>typeof e?.date==="string"&&typeof e?.id==="string"&&/^[0-9a-f-]{36}$/i.test(e.id)));
   }catch{say("브라우저 보관함을 열 수 없습니다. 파일을 직접 내려받으세요.");}
 },[]);
 async function save(){
   const {html,txt}=files();
   if(!ready||!html||busy)return;
   lock(true);say("저장 후 두 파일을 다시 읽고 있습니다.");view(undefined);
   let item:Edition|undefined,root:FileSystemDirectoryHandle|undefined;
   try{
     root=await library();
     item={id:crypto.randomUUID(),date:new Date().toLocaleString("ko-KR")};
     const dir=await root.getDirectoryHandle(item.id,{create:true});
     for(const [i,name] of filenames.entries()){
       const file=await dir.getFileHandle(name,{create:true});
       const stream=await file.createWritable();
       try{await stream.write(i===0?pressBlob(html,"html"):pressBlob(txt,"txt"));await stream.close();}
       catch(err){await stream.abort().catch(()=>{});throw err;}
     }
     const result=await readBack(item);
     if(result.html!==html||result.txt!==txt)throw new Error("content");
     const next=[item,...history];
     localStorage.setItem(shelf,JSON.stringify(next));list(next);view(result);
     say("저장 확인 · HTML과 TXT를 다시 읽어 두 파일의 내용이 원본과 일치합니다.");
   }catch{
     if(root&&item)await root.removeEntry(item.id,{recursive:true}).catch(()=>{});
     say("브라우저 저장을 확인하지 못했습니다. 위의 파일 받기를 이용하세요.");
   }finally{lock(false);}
 }
 async function open(item:Edition){
   try{view(await readBack(item));say("저장한 두 파일을 다시 열었습니다.");}
   catch{view(undefined);say("해당 파일을 읽을 수 없습니다.");}
 }
 async function remove(item:Edition){
   if(!confirm(item.date+" 보관본 두 파일을 이 브라우저에서 지울까요?"))return;
   try{
     await (await library()).removeEntry(item.id,{recursive:true});
     const next=history.filter(h=>h.id!==item.id);
     localStorage.setItem(shelf,JSON.stringify(next));list(next);view(undefined);say("보관본을 지웠습니다.");
   }catch{say("지울 수 없습니다. 브라우저 저장 설정을 확인하세요.");}
 }
 return <section className="archive" id="archive">
  <div className="folio"><b>내 브라우저 보관함 · {history.length}</b>
    <button disabled={!ready||busy} onClick={save}>두 파일 저장하고 열기</button></div>
  <p>이 브라우저의 사이트 저장소에 교정본과 내부 기록을 남깁니다. 제외한 원문도 포함되므로 개인 기기에서만 사용하세요. 사이트 데이터를 지우면 사라집니다.</p>
  <p role="status">{msg}</p>
  {history.map(item=><div key={item.id} className="folio"><button disabled={busy} onClick={()=>open(item)}>{item.date} 다시 열기</button>
    <button disabled={busy} onClick={()=>remove(item)}>지우기</button></div>)}
  {proof&&<>
    <p><strong>{proof.date} 보관본</strong> · 파일 2개 · {proof.size.toLocaleString("ko-KR")} 바이트</p>
    <div className="docActions">
      <PressLink content={proof.html} example={false} ext="html" title="보관본 HTML 다시 받기 ↓"/>
      <PressLink content={proof.txt} example={false} ext="txt" title="보관본 TXT 다시 받기 ↓"/>
    </div>
    <iframe title="저장된 교정본과 근거 부록" sandbox="" srcDoc={proof.html}/>
    <details><summary>내부 기록 TXT 열기</summary><pre>{proof.txt}</pre></details>
  </>}
 </section>;
}
