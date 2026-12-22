export type PressFiles={html:string|null;txt:string};
export function pressBlob(text:string,ext:keyof PressFiles){
 return new Blob(["\uFEFF",text],{type:(ext==="html"?"text/html":"text/plain")+";charset=utf-8"});
}
// No preview or parsing of files supplied for comparison. Bound reads by expected size.
export async function compareFiles(expected:PressFiles,files:File[]){
 if(!expected.html||files.length!==2)return false;
 for(const ext of ["html","txt"] as const){
   const file=files.find(f=>f.name.toLowerCase().endsWith("."+ext));
   const reference=pressBlob(expected[ext]!,ext);
   if(!file||file.size!==reference.size)return false;
   const a=new Uint8Array(await file.arrayBuffer());
   const b=new Uint8Array(await reference.arrayBuffer());
   if(a.length!==b.length||!a.every((v,i)=>v===b[i]))return false;
 }
 return true;
}
