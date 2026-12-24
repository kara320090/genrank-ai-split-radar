import {notFound} from "next/navigation";
import {resolvePage,origin} from "@/lib/pages";
import {topics} from "@/lib/lesson";
import {periodLabel} from "@/lib/proof";
import {Classroom} from "@/components/Classroom";
import "../../case.css";
import "./lesson.css";

type Props={params:Promise<{topic:string}>};
export const revalidate=21600;
export async function generateMetadata({params}:Props){
 const {topic}=await params;
 if(!Object.hasOwn(topics,topic))notFound();
 const title=topics[topic as keyof typeof topics]+" · 두 모둠의 미결 사건부";
 const description="같은 사건의 다른 단서를 나눠 가진 두 모둠이 AI 언급 기록을 대조합니다. 교사용 화면과 인쇄용 활동지 제공. 출처 GenRank.com";
 const url=new URL("/classroom/"+topic,origin);
 const imgUrl=new URL("/share/classroom/"+topic,origin);
 const images=[{url:imgUrl,width:1200,height:630,alt:title}];
 return {title,description,alternates:{canonical:url},openGraph:{title,description,url,locale:"ko_KR",type:"website",images},twitter:{card:"summary_large_image" as const,title,description,images:[imgUrl]}};
}

export default async function Lesson({params}:Props){
 const {topic}=await params;
 if(!Object.hasOwn(topics,topic))notFound();
 const {category,boot}=await resolvePage("/proof/"+topic);
 const {matrix,category:cat,splitAnalysis}=category.data;
 const rows=(splitAnalysis?.rows??[]).map(({id,slug,name,cells})=>({id,slug,name,cells}));
 return <Classroom dates={matrix?.window??{from_week:"",to_week:""}} key={topic} rows={rows} cat={topic} label={cat.name_ko}
  period={matrix?periodLabel(matrix.window):""} demo={category.mode==="demo"}
  stale={category.stale||boot.stale} week={matrix?.window.to_week??""}
  available={boot.data.categories.categories.map(c=>c.key).filter(k=>Object.hasOwn(topics,k))}/>;
}
