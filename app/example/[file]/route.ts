import {resolvePage,origin} from "@/lib/pages";
import {periodLabel} from "@/lib/proof";
import {editionId,publicEdition} from "@/lib/public-example";
import {pressBlob} from "@/lib/download";

export async function GET(req:Request,{params}:{params:Promise<{file:string}>}){
 const {file}=await params;
 const ext=file==="genrank-press.html"?"html":file==="genrank-internal.txt"?"txt":null;
 const revision=new URL(req.url).searchParams.get("edition");
 if(!ext||!revision||!/^[a-f0-9]{64}$/.test(revision))return new Response(null,{status:404});
 const {category}=await resolvePage("/");
 const {matrix,splitAnalysis,category:cat}=category.data;
 if(category.mode!=="live"||!matrix||!splitAnalysis)return new Response(null,{status:503});
 const pack=publicEdition(splitAnalysis.rows,cat.name_ko+" · "+periodLabel(matrix.window),cat.key,origin.origin);
 if(!pack||revision!==await editionId(pack[ext])){
   return new Response("예문 자료가 갱신되었습니다. 이전 화면에서 기기용 저장을 선택하세요.",{status:409,headers:{"Content-Type":"text/plain;charset=utf-8"}});
 }
 const blob=pressBlob(pack[ext],ext);
 return new Response(blob,{headers:{"Content-Type":blob.type,"Content-Disposition":'attachment; filename="'+file+'"',
   "X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex","Cache-Control":"private, no-store"}});
}
