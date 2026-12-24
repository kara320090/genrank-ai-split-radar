import {notFound} from "next/navigation";
import {topics} from "@/lib/lesson";
import {resolvePage} from "@/lib/pages";
import {Revisit} from "@/components/Revisit";
import "../../case.css";
export const revalidate=21600;
export const metadata={title:"다시 열린 사건 · 미결 사건부",description:"저장한 질문과 이번 주 기록을 대조합니다.",robots:{index:false}};
export default async function Replay({params}:{params:Promise<{topic:string}>}){
 const {topic}=await params;
 if(!Object.hasOwn(topics,topic))notFound();
 const {category}=await resolvePage("/proof/"+topic);
 const {matrix,splitAnalysis}=category.data;
 if(!matrix||category.stale)return <main className="room"><div className="casewrap notice"><h1>최신 측정 자료가 필요합니다.</h1><p>응답이 지연되었거나 최신 측정 자료를 받지 못했습니다.</p><a href="/">첫 화면으로</a></div></main>;
 return <Revisit cat={topic} dates={matrix.window} demo={category.mode==="demo"}
  rows={(splitAnalysis?.rows??[]).map(({id,slug,name,cells})=>({id,slug,name,cells}))}/>;
}
